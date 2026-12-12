import io
import zipfile

import pytest
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APIClient

from api.security import validate_file_content
from django.contrib.auth.models import User
from api.models import ReportProject


def _png(size=(10, 10)):
    buf = io.BytesIO()
    Image.new("RGB", size, "white").save(buf, "PNG")
    return buf.getvalue()


@override_settings(MAX_UPLOAD_SIZE_BYTES=1024)
def test_oversize_file_rejected():
    f = SimpleUploadedFile("a.pdf", b"%PDF-" + b"0" * 2000)
    with pytest.raises(ValidationError, match="upload limit"):
        validate_file_content(f)


def test_defaults_are_sane():
    from django.conf import settings
    assert settings.MAX_UPLOAD_SIZE_BYTES <= 50 * 1024 * 1024
    assert settings.DATA_UPLOAD_MAX_MEMORY_SIZE <= 20 * 1024 * 1024


def _docx_bytes(entries=2, payload=b"x"):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("word/document.xml", payload)
        for i in range(entries - 1):
            zf.writestr(f"word/extra{i}.xml", b"y")
    return buf.getvalue()


def test_valid_docx_accepted():
    assert validate_file_content(SimpleUploadedFile("a.docx", _docx_bytes())) == "docx"


@override_settings(MAX_DOCX_UNCOMPRESSED_BYTES=1000)
def test_zip_bomb_rejected():
    with pytest.raises(ValidationError, match="unreasonable"):
        validate_file_content(SimpleUploadedFile("a.docx", _docx_bytes(payload=b"0" * 50000)))


@override_settings(MAX_DOCX_ENTRIES=3)
def test_too_many_zip_entries_rejected():
    with pytest.raises(ValidationError, match="too many"):
        validate_file_content(SimpleUploadedFile("a.docx", _docx_bytes(entries=10)))


@pytest.mark.django_db
def test_report_image_endpoint_rejects_non_images_and_huge_pixels():
    user = User.objects.create_user("img_u", "i@example.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="P")
    c = APIClient(); c.force_authenticate(user)
    url = f"/api/projects/{project.id}/report-images/"
    data = {"caption": "Lab setup photo today"}
    bad = c.post(url, {**data, "file": SimpleUploadedFile("x.pdf", b"%PDF-1.4 x")}, format="multipart")
    assert bad.status_code == 400
    with override_settings(MAX_IMAGE_PIXELS=50):
        big = c.post(url, {**data, "file": SimpleUploadedFile("x.png", _png((100, 100)), "image/png")}, format="multipart")
    assert big.status_code == 400 and "could not be processed" in big.json()["error"]
