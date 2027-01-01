"""Deleting a report, upload or account also deletes its files, and nobody else's."""
from unittest.mock import MagicMock, patch

import pytest
from django.contrib.auth.models import User
from django.core.files.base import ContentFile

from api.models import ReportImage, ReportProject, SourceDocument
from api.storage import delete_prefix


@pytest.fixture
def media(settings, tmp_path):
    settings.MEDIA_ROOT = str(tmp_path)
    return tmp_path


@pytest.fixture
def remote():
    with patch("api.file_cleanup.delete_object") as single, patch("api.file_cleanup.delete_prefix") as prefix:
        yield single, prefix


def _project(name):
    user = User.objects.create_user(name, f"{name}@x.com", "pw-Str0ng-pass!")
    return ReportProject.objects.create(user=user, title=name)


def _document(project):
    return SourceDocument.objects.create(
        project=project, file=ContentFile(b"page", name="p.png"), original_filename="p.png", file_type="png")


@pytest.mark.django_db
def test_deleting_a_report_removes_only_its_files(media, remote, django_capture_on_commit_callbacks):
    single, prefix = remote
    mine, other = _project("a"), _project("b")
    my_file, other_file = media / _document(mine).file.name, media / _document(other).file.name
    organogram = media / "organograms" / f"organogram_proj_{mine.id}.png"
    organogram.parent.mkdir()
    organogram.write_bytes(b"x")
    project_id = mine.id
    with django_capture_on_commit_callbacks(execute=True):
        mine.delete()
    assert not my_file.exists() and not organogram.exists()
    assert other_file.exists()
    prefix.assert_called_once_with(f"projects/{project_id}/")
    single.assert_called_once_with(f"organograms/organogram_proj_{project_id}.png")


@pytest.mark.django_db
def test_deleting_an_account_removes_its_files(media, remote, django_capture_on_commit_callbacks):
    project = _project("c")
    path, project_id = media / _document(project).file.name, project.id
    with django_capture_on_commit_callbacks(execute=True):
        project.user.delete()
    assert not path.exists()
    remote[1].assert_called_once_with(f"projects/{project_id}/")


@pytest.mark.django_db
def test_deleting_one_upload_leaves_the_rest(media, remote, django_capture_on_commit_callbacks):
    project = _project("d")
    first, second = _document(project), _document(project)
    first_path, second_path, key = media / first.file.name, media / second.file.name, first.file.name
    with django_capture_on_commit_callbacks(execute=True):
        first.delete()
    assert not first_path.exists() and second_path.exists()
    remote[0].assert_called_once_with(key)
    remote[1].assert_not_called()


@pytest.mark.django_db
def test_deleting_a_report_image_removes_both_versions(media, remote, django_capture_on_commit_callbacks):
    image = ReportImage.objects.create(
        project=_project("e"), original_filename="i.png", caption="A test image",
        original_file=ContentFile(b"o", name="o.png"), processed_file=ContentFile(b"p", name="p.png"))
    paths = [media / image.original_file.name, media / image.processed_file.name]
    with django_capture_on_commit_callbacks(execute=True):
        image.delete()
    assert not any(path.exists() for path in paths)
    assert remote[0].call_count == 2


@pytest.mark.django_db
def test_files_stay_until_the_delete_commits(media, remote, django_capture_on_commit_callbacks):
    document = _document(_project("f"))
    path = media / document.file.name
    with django_capture_on_commit_callbacks(execute=False):
        document.delete()
    assert path.exists()


@pytest.mark.parametrize("prefix", ["", "/", "projects/1"])
def test_delete_prefix_refuses_unsafe_prefixes(prefix):
    with pytest.raises(ValueError):
        delete_prefix(prefix)


def test_delete_prefix_batches_and_falls_back():
    s3 = MagicMock()
    s3.get_paginator.return_value.paginate.return_value = [
        {"Contents": [{"Key": f"projects/1/{n}"} for n in range(1000)]}, {"Contents": [{"Key": "projects/1/last"}]}, {}]
    s3.delete_objects.side_effect = [{}, RuntimeError("not supported")]
    with patch("api.storage.get_s3_client", return_value=s3):
        assert delete_prefix("projects/1/") is True
    assert s3.delete_objects.call_count == 2
    assert s3.delete_object.call_args.kwargs["Key"] == "projects/1/last"
