import re
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2]
KEY_SHAPES = re.compile(r"\b(?:nak|nsk|sk|pk)_(?:live|test)_[A-Za-z0-9]{16,}\b")


def test_no_provider_style_keys_in_backend_sources():
    offenders = [
        str(p.relative_to(BACKEND))
        for p in BACKEND.rglob("*.py")
        if "tests" not in p.parts and KEY_SHAPES.search(p.read_text(errors="ignore"))
    ]
    assert not offenders, f"Credential-shaped strings found in: {offenders}"


def test_storage_migration_has_no_default_credentials():
    from django.core.management import load_command_class
    cmd = load_command_class("api", "migrate_storage_assets")
    parser = cmd.create_parser("manage.py", "migrate_storage_assets")
    opts = parser.parse_args([])
    assert not opts.source_access_key and not opts.source_secret_key
