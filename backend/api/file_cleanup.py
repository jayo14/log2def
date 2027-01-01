"""
Delete stored files when their database rows go.

Django leaves files behind on delete, and uploads are mirrored to object storage,
so both copies are removed here once the delete has committed.
"""
import logging
import shutil
from pathlib import Path

from django.conf import settings
from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import ReportImage, ReportProject, SourceDocument
from .storage import delete_object, delete_prefix

logger = logging.getLogger(__name__)


def _delete_file(storage, name: str) -> None:
    try:
        storage.delete(name)
    except Exception as exc:
        logger.error("Could not delete local file %s: %s", name, exc)
    delete_object(name)


def _deleted_directly(sender, origin) -> bool:
    """False when the row went because its report or account did; that path clears everything."""
    return getattr(origin, "model", type(origin)) is sender


@receiver(post_delete, sender=SourceDocument)
@receiver(post_delete, sender=ReportImage)
def delete_row_files(sender, instance, origin=None, **kwargs):
    if not _deleted_directly(sender, origin):
        return
    fields = ("file",) if sender is SourceDocument else ("original_file", "processed_file")
    for field_name in fields:
        stored = getattr(instance, field_name)
        if stored:
            transaction.on_commit(lambda storage=stored.storage, name=stored.name: _delete_file(storage, name))


@receiver(post_delete, sender=ReportProject)
def delete_project_files(sender, instance, **kwargs):
    project_id = int(instance.pk)
    guideline = instance.custom_guideline_file
    organogram = f"organograms/organogram_proj_{project_id}.png"

    def clean_up():
        media_root = Path(settings.MEDIA_ROOT)
        shutil.rmtree(media_root / "projects" / str(project_id), ignore_errors=True)
        (media_root / organogram).unlink(missing_ok=True)
        if guideline:
            _delete_file(guideline.storage, guideline.name)
        # The trailing slash keeps project 1 from matching project 10.
        delete_prefix(f"projects/{project_id}/")
        delete_object(organogram)

    transaction.on_commit(clean_up)
