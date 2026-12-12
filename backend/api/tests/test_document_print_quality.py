import shutil
from types import SimpleNamespace

import pytest
from django.contrib.auth.models import User
from docx import Document

from api.document_exporter import (
    build_toc_entries,
    export_report_documents,
    generate_docx_report,
    measure_toc_pages,
    to_roman,
)
from api.models import Report, ReportProject, ReportSection


def sec(key, chapter, title):
    return SimpleNamespace(section_key=key, chapter_number=chapter, title=title, chapter_title="")


def test_roman_numerals():
    assert [to_roman(n) for n in (1, 2, 4, 9, 14)] == ["i", "ii", "iv", "ix", "xiv"]


def test_toc_entries_come_from_real_sections_only():
    prelim = [sec("abstract", 0, "Abstract"), sec("table_of_contents", 0, "Table of Contents")]
    body = [sec("a", 1, "1.1 Intro"), sec("b", 1, "1.2 Scope"), sec("c", 2, "2.1 Org"),
            sec("references", 6, "References")]
    entries = build_toc_entries(prelim, body)
    labels = [e["label"] for e in entries]
    assert labels == ["Abstract", "Table of Contents", "CHAPTER ONE INTRODUCTION", "1.1 Intro",
                      "1.2 Scope", "CHAPTER TWO ORGANIZATION PROFILE", "2.1 Org",
                      "REFERENCES AND APPENDICES"]
    assert "Declaration" not in labels  # nothing is invented


def _make_report(user_name="pq"):
    user = User.objects.create_user(user_name, f"{user_name}@x.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="Sample")
    report = Report.objects.create(project=project, version=1)
    body = "<p>" + "Industrial training activity at the host company. " * 40 + "</p>"
    rows = [(0, "cover", "Cover", "<p>Cover</p>"), (0, "abstract", "Abstract", body),
            (0, "table_of_contents", "Table of Contents", ""),
            (1, "ch1_intro", "1.1 Introduction", body),
            (2, "ch2_org", "2.1 Organisation", body + "<table><tr><th>A</th></tr><tr><td>b</td></tr></table>"),
            (6, "references", "References", "<p>[1] ITF</p>")]
    for i, (c, k, t, h) in enumerate(rows):
        ReportSection.objects.create(report=report, section_key=k, chapter_number=c, title=t, content=h, order=i)
    return report


@pytest.mark.django_db
def test_docx_has_valid_page_field_and_black_headings(settings, tmp_path):
    settings.MEDIA_ROOT = str(tmp_path)
    path = generate_docx_report(_make_report(), enforce_quality=False)
    doc = Document(path)
    xml = doc.sections[-1].footer._element.xml
    # fldSimple must be a paragraph child, never nested inside a run.
    assert "<w:r><w:fldSimple" not in xml.replace("\n", "").replace("  ", "")
    assert 'instr="PAGE"' in xml
    for name in ("Heading 1", "Heading 2", "Heading 3"):
        assert str(doc.styles[name].font.color.rgb) == "000000"
    assert "TOC \\o" in doc.element.xml
    assert any(p.style.name == "Heading 1" for p in doc.paragraphs)


@pytest.mark.skipif(not (shutil.which("soffice") or shutil.which("libreoffice")), reason="LibreOffice missing")
@pytest.mark.django_db
def test_toc_page_numbers_match_rendered_pdf(settings, tmp_path):
    settings.MEDIA_ROOT = str(tmp_path)
    report = _make_report("pq2")
    result = export_report_documents(report, enforce_quality=False)
    entries = [
        {"label": "Abstract", "search": "Abstract", "prelim": True, "key": "abstract"},
        {"label": "Table of Contents", "search": "Table of Contents", "prelim": True, "key": "table_of_contents"},
        {"label": "c1", "search": "CHAPTER ONE", "prelim": False, "key": "chapter-1"},
        {"label": "c2", "search": "CHAPTER TWO", "prelim": False, "key": "chapter-2"},
    ]
    labels = measure_toc_pages(result["pdf_path"], entries)
    assert labels[0] == "ii" and labels[1] == "iii"
    assert labels[2] == "1" and labels[3] != ""
    # The printed TOC is consistent with the measurement.
    import pymupdf
    with pymupdf.open(result["pdf_path"]) as pdf:
        toc_text = pdf[2].get_text()
    assert "CHAPTER ONE" in toc_text and "iii" in toc_text
