"""
Background job dispatch.

With REDIS_URL configured, jobs go to an RQ queue consumed by `manage.py run_worker`
(which may run on a different host; files are exchanged through S3). Without Redis,
or if Redis is unreachable, jobs fall back to a daemon thread in the web process.
"""
import logging
import threading
from datetime import timedelta

from django.conf import settings
from django.db import close_old_connections
from django.utils import timezone

logger = logging.getLogger(__name__)

_redis_conn = None


def queue_enabled() -> bool:
    return bool(getattr(settings, 'REDIS_URL', ''))


def get_redis():
    global _redis_conn
    if _redis_conn is None:
        import redis
        _redis_conn = redis.from_url(settings.REDIS_URL)
    return _redis_conn


def get_queue():
    from rq import Queue
    return Queue(settings.RQ_QUEUE_NAME, connection=get_redis(), default_timeout=settings.RQ_JOB_TIMEOUT)


def dispatch(func, *args, local_only: bool = False) -> str:
    """Run `func(*args)` on the worker queue, or in a thread when no queue is available.
    Returns 'queue' or 'thread'. `func` must be importable (module-level).
    local_only forces the thread path (e.g. the source file is not in shared storage)."""
    if queue_enabled() and not local_only:
        try:
            get_queue().enqueue(
                func, *args,
                job_timeout=settings.RQ_JOB_TIMEOUT, result_ttl=600, failure_ttl=86400,
            )
            return 'queue'
        except Exception:
            logger.exception('Could not enqueue %s; running it in-process instead', getattr(func, '__name__', func))
    threading.Thread(target=_run_safely, args=(func, args), daemon=True).start()
    return 'thread'


def _run_safely(func, args):
    try:
        func(*args)
    except Exception:
        logger.exception('Background job %s failed', getattr(func, '__name__', func))
    finally:
        close_old_connections()


# --- Job bodies (executed by the worker or the fallback thread) ---

def run_document_job(doc_id: int) -> None:
    from .document_processor import process_source_document
    from .models import SourceDocument
    close_old_connections()
    try:
        process_source_document(doc_id)
    except Exception:
        logger.exception('Document processing failed for doc %s', doc_id)
        SourceDocument.objects.filter(id=doc_id).update(
            status='error', error_message='Processing failed. Please try again or re-upload the document.',
        )
        raise
    finally:
        close_old_connections()


def run_export_job(job_id: int) -> None:
    from .document_exporter import export_report_documents, generate_docx_report
    from .document_quality import QualityGateError
    from .models import ExportJob
    close_old_connections()
    job = ExportJob.objects.select_related('project').filter(id=job_id).first()
    if not job:
        return
    try:
        job.status, job.progress_percent, job.error = 'processing', 35, ''
        job.save(update_fields=['status', 'progress_percent', 'error', 'updated_at'])
        project = job.project
        if not hasattr(project, 'report'):
            raise LookupError('Report not generated')

        paid_or_pro = project.is_pro or project.payment_orders.filter(
            status='paid', digital_files_unlocked=True
        ).exists()

        def build(enforce_quality):
            if job.fmt == 'docx':
                return generate_docx_report(project.report, enforce_quality=enforce_quality)
            return export_report_documents(project.report, enforce_quality=enforce_quality)['pdf_path']

        try:
            path = build(True)
        except QualityGateError:
            if not paid_or_pro:
                raise
            logger.warning('Quality gate failed for project %s %s export; exporting anyway (paid/pro)', project.id, job.fmt)
            path = build(False)

        job.status, job.progress_percent, job.result_path = 'ready', 100, str(path)
        job.save(update_fields=['status', 'progress_percent', 'result_path', 'updated_at'])
    except QualityGateError as exc:
        job.status, job.progress_percent, job.error = 'failed', 0, str(exc)
        job.quality_gate = exc.result
        job.save(update_fields=['status', 'progress_percent', 'error', 'quality_gate', 'updated_at'])
    except LookupError:
        job.status, job.progress_percent, job.error = 'failed', 0, 'Report not generated'
        job.save(update_fields=['status', 'progress_percent', 'error', 'updated_at'])
    except Exception:
        logger.exception('Export job %s failed', job_id)
        job.status, job.progress_percent = 'failed', 0
        job.error = 'Export failed. Please try again.'
        job.save(update_fields=['status', 'progress_percent', 'error', 'updated_at'])
    finally:
        close_old_connections()


def recover_stuck_documents(max_age_minutes: int = 15) -> int:
    """Re-dispatch documents left in uploaded/processing by a crash or restart."""
    from .models import ExportJob, SourceDocument
    cutoff = timezone.now() - timedelta(minutes=max_age_minutes)
    count = 0
    for doc in SourceDocument.objects.filter(status__in=['uploaded', 'processing'], uploaded_at__lt=cutoff):
        dispatch(run_document_job, doc.id)
        count += 1
    ExportJob.objects.filter(status__in=ExportJob.ACTIVE_STATUSES, updated_at__lt=cutoff).update(
        status='failed', error='Export was interrupted. Please try again.',
    )
    return count
