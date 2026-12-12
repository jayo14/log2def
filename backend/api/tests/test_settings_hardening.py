from django.conf import settings


def test_cors_is_not_open_with_credentials():
    assert settings.CORS_ALLOW_CREDENTIALS is False
    assert settings.CORS_ALLOW_ALL_ORIGINS is False


import os
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2]


def _load_settings(**env):
    base = {k: v for k, v in os.environ.items() if not k.startswith(('DJANGO_', 'DATABASE_URL', 'RENDER_'))}
    base.update(DB_ENGINE='sqlite', **env)
    code = "import core.settings as s; print(s.SECRET_KEY[:8], s.ALLOWED_HOSTS, s.STORAGES['staticfiles']['BACKEND'])"
    return subprocess.run([sys.executable, '-c', code], cwd=BACKEND, env=base, capture_output=True, text=True)


def test_production_requires_real_secret_key():
    res = _load_settings(DJANGO_DEBUG='False')
    assert res.returncode != 0 and 'DJANGO_SECRET_KEY' in res.stderr


def test_production_does_not_add_wildcard_hosts():
    res = _load_settings(DJANGO_DEBUG='False', DJANGO_SECRET_KEY='x' * 60, DJANGO_ALLOWED_HOSTS='api.example.com')
    assert res.returncode == 0, res.stderr
    assert "'api.example.com'" in res.stdout
    assert 'vercel' not in res.stdout and 'onrender' not in res.stdout and 'testserver' not in res.stdout
    assert 'CompressedManifestStaticFilesStorage' in res.stdout
