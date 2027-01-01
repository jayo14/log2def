"""Which school a report is for. The bundled logo and wording belong to LASUSTECH only."""
from __future__ import annotations

import re

LASUSTECH_NAME = "Lagos State University of Science and Technology"

# Answers that say "not LASUSTECH" without naming a school or college.
_UNNAMED = {"other", "another nigerian university", "polytechnic or college"}


def is_lasustech(name: str | None) -> bool:
    """True for LASUSTECH, and for older reports saved before a school was asked for."""
    clean = re.sub(r"[^a-z]+", " ", (name or "").lower()).strip()
    if not clean:
        return True
    return "lasustech" in clean or re.search(r"lagos state university of science (and )?tech", clean) is not None


def stated_name(value: str | None) -> str:
    """The school or college as typed, or "" when the student only chose "Other"."""
    clean = re.sub(r"\s+", " ", (value or "")).strip()
    return "" if clean.lower() in _UNNAMED else clean


def project_is_lasustech(project) -> bool:
    return is_lasustech(getattr(project, "university_name", ""))
