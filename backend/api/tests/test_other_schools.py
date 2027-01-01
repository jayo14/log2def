"""Reports for students outside LASUSTECH must not carry LASUSTECH's identity."""
from datetime import date
from types import SimpleNamespace

import pytest
from django.contrib.auth.models import User
from docx import Document
from docx.oxml.ns import qn

from api.document_exporter import generate_docx_report, remove_institution_logo
from api.document_model import model_from_sections
from api.institutions import is_lasustech, stated_name
from api.models import Report, ReportProject, ReportSection
from api.report_clustering import synthesize_recommendations_section
from api.report_generator import generate_full_report, render_title_page_html, render_title_page_text
from api.templates import LASUSTECH_CS_V2

LASUSTECH = "Lagos State University of Science and Technology"


@pytest.mark.parametrize("name, expected", [
    ("", True), (None, True), ("LASUSTECH", True), (LASUSTECH, True), (f"{LASUSTECH} (LASUSTECH)", True),
    ("Lagos State University of Science & Technology", True),
    ("Lagos State University", False), ("University of Lagos", False), ("Other", False),
])
def test_is_lasustech(name, expected):
    assert is_lasustech(name) is expected


def test_stated_name_ignores_placeholders():
    assert stated_name("Other") == ""
    assert stated_name("Another Nigerian university") == ""
    assert stated_name("  University  of Lagos ") == "University of Lagos"


def _project(**kwargs):
    values = dict(
        university_name="University of Lagos", college="Faculty of Engineering", faculty_school="",
        department="Mechanical Engineering", degree="", programme="", full_name="Ada Obi",
        matric_number="190401001", organization_name="Acme Ltd", organization_address="1 Broad Street",
    )
    return SimpleNamespace(**{**values, **kwargs})


def test_title_page_uses_the_students_school():
    html = render_title_page_html(_project(), "2 March 2026", "22 May 2026", "12 weeks", use_ai=False)
    text = render_title_page_text(_project(), "2 March 2026", "22 May 2026", "12 weeks")
    for page in (html, text):
        assert "UNIVERSITY OF LAGOS" in page
        assert "FACULTY OF ENGINEERING" in page
        assert LASUSTECH.upper() not in page.upper()
        assert "INFORMATION AND COMMUNICATION" not in page
    assert "<img" not in html


def test_title_page_leaves_out_an_unnamed_school():
    html = render_title_page_html(_project(university_name="Other", college="Other"), use_ai=False)
    assert "COLLEGE:" not in html
    assert "OTHER" not in html
    assert LASUSTECH.upper() not in html.upper()


def test_title_page_escapes_the_school_name():
    html = render_title_page_html(_project(university_name="<script>x</script>"), use_ai=False)
    assert "<script>" not in html.lower()


def test_lasustech_title_page_is_unchanged():
    html = render_title_page_html(_project(university_name=LASUSTECH, college="College of Basic Science"), use_ai=False)
    assert html.count("<img") == 1
    assert LASUSTECH.upper() in html
    assert "COLLEGE: COLLEGE OF BASIC SCIENCE" in html


def test_recommendations_address_the_right_university():
    assert "To University of Lagos:" in synthesize_recommendations_section("Acme", university_name="University of Lagos")
    assert "To the University:" in synthesize_recommendations_section("Acme", university_name="Other")
    assert "LASUSTECH" in synthesize_recommendations_section("Acme")


def test_remove_institution_logo_keeps_other_images():
    own = '<img src="/media/my-school.png" alt="My school"/>'
    html = f'<img src="data:image/png;base64,AAAA" data-src="/api/institutions/lasustech/logo/"/>{own}'
    assert remove_institution_logo(html) == own


def _cover_images(path):
    count = 0
    for child in Document(path).element.body.iterchildren():
        count += len(list(child.iter(qn("w:drawing"))))
        if child.tag == qn("w:p") and child.find(f"{qn('w:pPr')}/{qn('w:sectPr')}") is not None:
            break
    return count


@pytest.mark.django_db
@pytest.mark.parametrize("university, logos", [("University of Lagos", 0), (LASUSTECH, 1)])
def test_exported_cover_logo(settings, tmp_path, university, logos):
    settings.MEDIA_ROOT = str(tmp_path)
    user = User.objects.create_user("s", "s@x.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="t", university_name=university)
    report = Report.objects.create(
        project=project, template_version="lasustech_cs:2.0.0", template_snapshot=LASUSTECH_CS_V2)
    # Saved before this change, so it still carries the logo for everyone.
    old_cover = render_title_page_html(_project(university_name=LASUSTECH), use_ai=False)
    ReportSection.objects.create(report=report, section_key="title_page", chapter_number=0, title="Title Page", content=old_cover)
    ReportSection.objects.create(report=report, section_key="ch1_scope", chapter_number=1, title="1.4 Scope", content="<p>Scope.</p>", order=1)
    report.document_model = model_from_sections(report, LASUSTECH_CS_V2).to_dict()
    report.save()
    assert _cover_images(generate_docx_report(report, enforce_quality=False)) == logos


@pytest.mark.django_db
def test_regenerating_repairs_an_old_title_page_but_not_an_edited_one():
    user = User.objects.create_user("r", "r@x.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(
        user=user, title="t", university_name=LASUSTECH, full_name="Ada Obi",
        training_start_date=date(2026, 3, 2), training_end_date=date(2026, 8, 14))
    generate_full_report(project)
    project.university_name = "University of Lagos"
    project.save()
    title = generate_full_report(project).sections.get(section_key="title_page")
    assert "UNIVERSITY OF LAGOS" in title.content and "<img" not in title.content

    title.content, title.last_edited_by_student = f"<p>{LASUSTECH}, my own wording, kept as it is.</p>", True
    title.save()
    kept = generate_full_report(project).sections.get(section_key="title_page")
    assert "my own wording" in kept.content
