import pytest
from django.conf import settings
from rest_framework.test import APIClient


@pytest.fixture
def media_files(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    (tmp_path / "projects/1/exports").mkdir(parents=True)
    (tmp_path / "projects/1/exports/report.pdf").write_bytes(b"%PDF-secret")
    (tmp_path / "guidelines").mkdir()
    (tmp_path / "guidelines/g.pdf").write_bytes(b"%PDF-g")
    (tmp_path / "projects/1/report-images").mkdir()
    (tmp_path / f"projects/1/report-images/{'a' * 32}.jpg").write_bytes(b"img")
    (tmp_path / "projects/1/report-images/guess.jpg").write_bytes(b"img")
    return tmp_path


@pytest.mark.parametrize("path", [
    "projects/1/exports/report.pdf",
    "guidelines/g.pdf",
    "projects/1/report-images/guess.jpg",
    "projects/1/../exports/report.pdf",
])
def test_private_media_not_served_anonymously(media_files, path):
    assert APIClient().get(f"/media/{path}").status_code == 404


def test_uuid_named_image_still_served(media_files):
    assert APIClient().get(f"/media/projects/1/report-images/{'a' * 32}.jpg").status_code == 200
