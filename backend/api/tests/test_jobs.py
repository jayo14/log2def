from unittest import mock

import fakeredis
import pytest
from django.contrib.auth.models import User
from django.test import override_settings

from api import jobs
from api.models import ExportJob, ReportProject, Report


def _noop(x):
    return x


@pytest.fixture
def fake_redis(monkeypatch):
    server = fakeredis.FakeServer()
    conn = fakeredis.FakeRedis(server=server)
    monkeypatch.setattr(jobs, '_redis_conn', conn)
    return conn


def test_dispatch_uses_thread_without_redis():
    with override_settings(REDIS_URL=''), mock.patch.object(jobs.threading, 'Thread') as t:
        assert jobs.dispatch(_noop, 1) == 'thread'
    t.return_value.start.assert_called_once()


def test_dispatch_enqueues_with_redis(fake_redis):
    with override_settings(REDIS_URL='redis://fake'):
        assert jobs.dispatch(_noop, 5) == 'queue'
    assert jobs.get_queue().count == 1


def test_dispatch_falls_back_when_redis_down():
    with override_settings(REDIS_URL='redis://fake'), \
            mock.patch.object(jobs, 'get_queue', side_effect=ConnectionError('down')), \
            mock.patch.object(jobs.threading, 'Thread') as t:
        assert jobs.dispatch(_noop, 1) == 'thread'
    t.return_value.start.assert_called_once()


@pytest.mark.django_db
def test_export_job_ready_and_quality_failure_recorded():
    from api.document_quality import QualityGateError
    user = User.objects.create_user('job_u', 'j@example.com', 'pw-Str0ng-pass!')
    project = ReportProject.objects.create(user=user, title='P')
    Report.objects.create(project=project, version=1)
    job = ExportJob.objects.create(project=project, fmt='docx')
    with mock.patch('api.document_exporter.generate_docx_report', return_value='/tmp/x.docx'):
        jobs.run_export_job(job.id)
    job.refresh_from_db()
    assert (job.status, job.progress_percent, job.result_path) == ('ready', 100, '/tmp/x.docx')

    job2 = ExportJob.objects.create(project=project, fmt='docx')
    err = QualityGateError({'passed': False})
    with mock.patch('api.document_exporter.generate_docx_report', side_effect=err):
        jobs.run_export_job(job2.id)
    job2.refresh_from_db()
    assert job2.status == 'failed' and job2.quality_gate == {'passed': False}


@pytest.mark.django_db
def test_unexpected_export_error_is_generic():
    user = User.objects.create_user('job_u2', 'j2@example.com', 'pw-Str0ng-pass!')
    project = ReportProject.objects.create(user=user, title='P')
    Report.objects.create(project=project, version=1)
    job = ExportJob.objects.create(project=project, fmt='pdf')
    with mock.patch('api.document_exporter.export_report_documents', side_effect=RuntimeError('secret db password')):
        jobs.run_export_job(job.id)
    job.refresh_from_db()
    assert job.status == 'failed' and 'secret' not in job.error


@pytest.mark.django_db(transaction=True)
def test_rq_worker_executes_enqueued_document_job(fake_redis):
    from rq import SimpleWorker
    user = User.objects.create_user('job_w', 'w@example.com', 'pw-Str0ng-pass!')
    project = ReportProject.objects.create(user=user, title='P')
    from api.models import SourceDocument
    doc = SourceDocument.objects.create(project=project, original_filename='n', file_type='note', status='uploaded')
    with override_settings(REDIS_URL='redis://fake'), \
            mock.patch('api.document_processor.process_source_document') as proc:
        assert jobs.dispatch(jobs.run_document_job, doc.id) == 'queue'
        SimpleWorker([jobs.get_queue()], connection=fake_redis).work(burst=True)
    proc.assert_called_once_with(doc.id)


@pytest.mark.django_db
def test_recover_stuck_documents_requeues_old_uploads_only():
    from datetime import timedelta
    from django.utils import timezone
    from api.models import SourceDocument
    user = User.objects.create_user('job_r', 'r@example.com', 'pw-Str0ng-pass!')
    project = ReportProject.objects.create(user=user, title='P')
    old = SourceDocument.objects.create(project=project, original_filename='a', file_type='note', status='processing')
    SourceDocument.objects.create(project=project, original_filename='b', file_type='note', status='uploaded')
    SourceDocument.objects.create(project=project, original_filename='c', file_type='note', status='processed')
    SourceDocument.objects.filter(id=old.id).update(uploaded_at=timezone.now() - timedelta(hours=1))
    with mock.patch.object(jobs, 'dispatch') as d:
        assert jobs.recover_stuck_documents() == 1
    d.assert_called_once_with(jobs.run_document_job, old.id)
