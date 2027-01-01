import csv

from django.core.management.base import BaseCommand
from django.db.models import Sum

from api.models import Report
from api.report_clustering import has_canned_text

COLUMNS = [
    "report_id", "project_id", "student", "email", "paid", "downloads", "last_exported",
    "sections_to_replace", "sections_student_edited", "only_in_earlier_version",
]


class Command(BaseCommand):
    help = (
        "List reports holding standard text that older versions added whatever the student did. "
        "Read-only. Prints CSV with names and emails, so handle the output as private data."
    )

    def add_arguments(self, parser):
        parser.add_argument("--paid-only", action="store_true", help="Only reports with a paid order")

    def handle(self, *args, **options):
        writer = csv.writer(self.stdout, lineterminator="\n")
        writer.writerow(COLUMNS)
        checked = found = 0
        reports = Report.objects.select_related("project__user").prefetch_related("sections").order_by("id")
        for report in reports.iterator(chunk_size=100):
            checked += 1
            replace, edited = [], []
            for section in report.sections.all():
                if has_canned_text(section.content):
                    (edited if section.last_edited_by_student else replace).append(section.section_key)
            earlier = not replace and not edited and self._in_earlier_version(report)
            if not (replace or edited or earlier):
                continue

            project = report.project
            orders = project.payment_orders.filter(status="paid")
            paid = orders.exists()
            if options["paid_only"] and not paid:
                continue
            found += 1
            exported = report.last_exported_at
            writer.writerow([_safe(value) for value in (
                report.id, project.id, project.full_name or project.user.get_full_name(), project.user.email,
                "yes" if paid else "no", orders.aggregate(total=Sum("download_count"))["total"] or 0,
                exported.date().isoformat() if exported else "",
                " ".join(replace), " ".join(edited), "yes" if earlier else "no",
            )])
        self.stderr.write(f"{found} affected of {checked} reports checked.")

    @staticmethod
    def _in_earlier_version(report) -> bool:
        """The student may have downloaded a version that has since been regenerated."""
        for snapshot in report.versions.values_list("sections_snapshot", flat=True).iterator():
            if any(has_canned_text(item.get("content", "")) for item in snapshot or [] if isinstance(item, dict)):
                return True
        return False


def _safe(value):
    """Stop a spreadsheet from running a name that starts like a formula."""
    text = str(value)
    return f"'{text}" if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text
