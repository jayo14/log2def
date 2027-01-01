import csv
import io

import pytest
from django.contrib.auth.models import User
from django.core.management import call_command

from api.models import PaymentOrder, Report, ReportProject, ReportSection, ReportVersion

OLD = "<p>Subsequent work focused on Gymoraflow mobile in React Native and Supabase.</p>"


def _report(name, content="<p>I fed the birds.</p>", edited=False, paid=False, full_name=""):
    user = User.objects.create_user(name, f"{name}@x.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="t", full_name=full_name or name)
    report = Report.objects.create(project=project)
    ReportSection.objects.create(
        report=report, section_key="ch4_summary", chapter_number=4, title="4.1 Summary",
        content=content, last_edited_by_student=edited)
    if paid:
        PaymentOrder.objects.create(project=project, user=user, order_type="digital", status="paid", download_count=2)
    return report


def _run(*args):
    out, err = io.StringIO(), io.StringIO()
    call_command("list_affected_reports", *args, stdout=out, stderr=err)
    return {row["email"]: row for row in csv.DictReader(io.StringIO(out.getvalue()))}, err.getvalue()


@pytest.mark.django_db
def test_lists_only_affected_reports_and_changes_nothing():
    _report("clean")
    old = _report("old", OLD, paid=True)
    _report("edited", OLD, edited=True)
    past = _report("past")
    ReportVersion.objects.create(report=past, version_number=1, sections_snapshot=[{"section_key": "x", "content": OLD}])

    rows, summary = _run()
    assert set(rows) == {"old@x.com", "edited@x.com", "past@x.com"}
    assert rows["old@x.com"]["sections_to_replace"] == "ch4_summary"
    assert (rows["old@x.com"]["paid"], rows["old@x.com"]["downloads"]) == ("yes", "2")
    assert rows["edited@x.com"]["sections_student_edited"] == "ch4_summary"
    assert rows["past@x.com"]["only_in_earlier_version"] == "yes"
    assert "3 affected of 4" in summary
    assert old.sections.get().content == OLD
    assert set(_run("--paid-only")[0]) == {"old@x.com"}


@pytest.mark.django_db
def test_names_cannot_run_as_spreadsheet_formulas():
    _report("f", OLD, full_name="=HYPERLINK(1)")
    assert _run()[0]["f@x.com"]["student"] == "'=HYPERLINK(1)"
