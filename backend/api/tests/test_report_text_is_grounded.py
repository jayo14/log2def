"""Reports may only say what the student entered or what the logbook records."""
import re
from datetime import date

import pytest
from django.contrib.auth.models import User
from docx import Document
from rest_framework.test import APIClient

from api.document_exporter import generate_docx_report
from api.document_quality import evaluate_report_quality
from api.models import LogbookEntry, PaymentOrder, ReportProject
from api.report_clustering import (
    categorise_tools, cluster_logbook_entries, derive_categorised_skills, has_canned_text,
    synthesize_challenges_and_solutions, synthesize_history_section, synthesize_objectives_section,
    synthesize_recommendations_section, synthesize_structure_section,
)
from api.report_generator import generate_full_report, regenerate_single_section

SOFTWARE_WORDS = (
    "docker", "api", "react", "software", "fastapi", "gymoraflow", "quiza", "nexa", "butane", "ui/ux", "sprint",
    "web ", "mobile", "esports", "computer science", "managing director", "technical lead", "git",
)

FARM_WEEKS = {
    1: "I toured the poultry pens and attended a biosecurity briefing.",
    2: "I weighed maize and soya meal and mixed layer feed in the digital mixer.",
    4: "I vaccinated day-old chicks and performed record keeping.",
    6: "I collected and graded eggs for the morning market.",
    9: "I cleaned the drinkers and drew a diagram of the pen layout.",
}


def _project(name="farm", **kwargs):
    user = User.objects.create_user(name, f"{name}@x.com", "pw-Str0ng-pass!")
    values = dict(
        title="t", university_name="University of Ibadan", college="Faculty of Agriculture", department="Animal Science",
        full_name="Amaka Okafor", matric_number="200101", organization_name="Green Acres Farm",
        organization_address="4 Farm Road, Ogun State", placement_department="Poultry Unit",
        training_start_date=date(2026, 3, 2), training_end_date=date(2026, 5, 22),
        guided_intake={
            "organisation_what": "A poultry and livestock farm.",
            "organisation_when_where": "Founded in 2011 in Ogun State.",
            "organisation_objectives": "To produce affordable eggs and meat",
            "head_title": "Farm Manager", "organisation_units": ["Poultry Unit", "Feed Mill"],
            "student_unit": "Poultry Unit", "supervisor_title": "Pen Supervisor",
            "duties": "Feeding the birds\nRecording egg counts",
            "challenge_pairs": {"pairs": [{"challenge": "Power cuts stopped the brooder", "solution": "We used charcoal stoves"}]},
            "recommendations": "Provide students with protective boots",
        },
    )
    project = ReportProject.objects.create(user=user, **{**values, **kwargs})
    for week, text in FARM_WEEKS.items():
        LogbookEntry.objects.create(
            project=project, week_number=week, day_of_week="Monday", verified_text=text, is_verified=True,
            entry_date=date.fromordinal(date(2026, 3, 2).toordinal() + (week - 1) * 7))
    return project


def _text(report, *keys):
    sections = report.sections.all()
    if keys:
        sections = sections.filter(section_key__in=keys)
    return " ".join(sections.values_list("content", flat=True))


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path, monkeypatch):
    settings.MEDIA_ROOT = str(tmp_path)
    monkeypatch.setattr("api.report_generator.is_ai_available", lambda: False)


@pytest.mark.django_db
def test_a_farm_report_has_no_software_work():
    report = generate_full_report(_project())
    text = _text(report).lower()
    for word in SOFTWARE_WORDS:
        assert not re.search(rf"(?<!\w){re.escape(word.strip())}(?!\w)", text), word
    assert not has_canned_text(text)


@pytest.mark.django_db
def test_every_entry_and_answer_reaches_the_report():
    report = generate_full_report(_project())
    activities = _text(report, "ch3_activities")
    for entry in FARM_WEEKS.values():
        assert entry in activities
    text = _text(report)
    for answer in ("Feeding the birds.", "Recording egg counts.", "Farm Manager", "Pen Supervisor", "protective boots",
                   "Power cuts stopped the brooder.", "We used charcoal stoves.", "affordable eggs and meat", "2011"):
        assert answer in text, answer


@pytest.mark.django_db
def test_the_report_passes_the_export_check():
    report = generate_full_report(_project())
    quality = evaluate_report_quality(report)
    assert quality["blockers"] == []
    body = "\n".join(p.text for p in Document(generate_docx_report(report)).paragraphs)
    assert "graded eggs" in body


@pytest.mark.django_db
def test_missing_answers_are_not_filled_in():
    report = generate_full_report(_project("bare", guided_intake={}, placement_department=""))
    text = _text(report).lower()
    for word in SOFTWARE_WORDS:
        assert not re.search(rf"(?<!\w){re.escape(word.strip())}(?!\w)", text), word
    assert "no recommendations were recorded" in text
    assert not report.sections.filter(section_key__in=["ch3_challenges", "ch3_solutions"]).exists()


def test_keywords_match_whole_words_only():
    entries = [{"week_number": 1, "text": "I performed a digital survey, drew a diagram, and raised capital in the building."}]
    assert cluster_logbook_entries(entries)[0]["topics"] == []
    assert "Git" not in categorise_tools([], entries)
    assert "switch" not in derive_categorised_skills(cluster_logbook_entries([{"week_number": 1, "text": "I fixed a light switch."}]))


def test_named_work_is_reported_with_its_weeks():
    entries = [{"week_number": 1, "text": "I crimped Cat6 cables."}, {"week_number": 2, "text": "I labelled ports."}]
    clusters = cluster_logbook_entries(entries)
    assert clusters[0]["heading"] == "WEEK 1-2: Network Cabling"
    assert "Network Cabling, from work in week 1." in derive_categorised_skills(clusters)


def test_long_placements_keep_every_entry_and_real_week_numbers():
    entries = [{"week_number": w, "text": f"I completed task number {w}."} for w in range(1, 25) for _ in range(2)]
    clusters = cluster_logbook_entries(entries)
    assert sorted(w for c in clusters for w in c["weeks"]) == list(range(1, 25))
    assert all(f"task number {w}." in " ".join(c["prose"] for c in clusters) for w in range(1, 25))


def test_tools_are_listed_without_invented_uses():
    html = categorise_tools(["Multimeter", "<b>Saw</b>"], [{"week_number": 3, "text": "I used a multimeter."}])
    assert "Multimeter: recorded in week 3." in html
    assert "Other Tools and Equipment" in html
    assert "<b>" not in html


def test_organisation_sections_follow_the_answers():
    assert synthesize_history_section("ACME LTD", "", {}) == "No background information on Acme Ltd was available."
    assert "Acme is a bakery." in synthesize_history_section("Acme", "", {"organisation_what": "A bakery"})
    assert synthesize_objectives_section("Acme", {"organisation_objectives": "To bake bread"}) == "The main objective of Acme is to bake bread."
    assert synthesize_structure_section("Acme", intake={"head_title": "Head Baker"}) == "Acme is headed by the Head Baker."


def test_challenges_and_recommendations_keep_the_students_words():
    assert synthesize_challenges_and_solutions({}) == ("", "")
    pairs = {"challenge_pairs": {"pairs": [{"challenge": "The docker api failed", "solution": "I restarted it"}]}}
    assert synthesize_challenges_and_solutions(pairs) == ("The docker api failed.", "I restarted it.")
    assert synthesize_recommendations_section({"recommendations": "1. More boots\n2. Better lights"}) == "1. More boots.\n\n2. Better lights."


@pytest.mark.django_db
def test_regenerating_replaces_old_standard_text_but_keeps_edits():
    project = _project()
    report = generate_full_report(project)
    old = "<p>Subsequent work focused on Gymoraflow mobile in React Native and Supabase.</p>"
    report.sections.filter(section_key="ch4_summary").update(content=old)
    report.sections.filter(section_key="ch3_duties").update(content=old, last_edited_by_student=True)
    report = generate_full_report(project)
    assert "Gymoraflow" not in _text(report, "ch4_summary")
    assert "Gymoraflow" in _text(report, "ch3_duties")
    assert "sample_text" in {w["code"] for w in evaluate_report_quality(report)["warnings"]}


@pytest.mark.django_db
def test_every_section_can_be_regenerated_alone():
    report = generate_full_report(_project())
    for section in list(report.sections.exclude(section_key="title_page")):
        before = section.content
        assert regenerate_single_section(section).content == before, section.section_key
    certification = report.sections.get(section_key="certification").content
    assert "Amaka Okafor" in certification and "Green Acres Farm" in certification


@pytest.mark.django_db
def test_regenerating_an_unanswered_section_explains_and_changes_nothing():
    project = _project()
    project.guided_intake["dedication"] = "To my parents."
    project.save()
    section = generate_full_report(project).sections.get(section_key="dedication")
    project.guided_intake.pop("dedication")
    project.save()
    client = APIClient()
    client.force_authenticate(project.user)
    url = f"/api/projects/{project.id}/report/sections/{section.id}/regenerate/"
    response = client.post(url)
    assert response.status_code == 400 and "no answer" in response.data["error"]
    section.refresh_from_db()
    assert "To my parents." in section.content


@pytest.mark.django_db
@pytest.mark.parametrize("target", ["report", "account"])
def test_payment_records_survive_deletion(target):
    project = _project("payer")
    order = PaymentOrder.objects.create(project=project, user=project.user, order_type="digital", status="paid")
    (project if target == "report" else project.user).delete()
    order.refresh_from_db()
    assert order.project is None and order.status == "paid"
    assert str(order)
