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
    base = {k: v for k, v in os.environ.items() if not k.startswith(('DJANGO_', 'DATABASE_URL', 'RENDER'))}
    base.update(DB_ENGINE='sqlite', **env)
    code = "import core.settings as s; print(s.SECRET_KEY[:8], s.ALLOWED_HOSTS, s.STORAGES['staticfiles']['BACKEND'])"
    return subprocess.run([sys.executable, '-c', code], cwd=BACKEND, env=base, capture_output=True, text=True)


def test_production_requires_real_secret_key():
    res = _load_settings(DJANGO_DEBUG='False')
    assert res.returncode != 0 and 'DJANGO_SECRET_KEY' in res.stderr


def test_debug_is_off_unless_asked_for():
    res = _load_settings()
    assert res.returncode != 0 and 'DJANGO_SECRET_KEY' in res.stderr
    assert _load_settings(DJANGO_DEBUG='True').returncode == 0


def test_debug_cannot_be_turned_on_when_hosted_on_render():
    res = _load_settings(DJANGO_DEBUG='True', RENDER='true')
    assert res.returncode != 0 and 'DJANGO_SECRET_KEY' in res.stderr


def test_example_secret_key_is_refused():
    example = (BACKEND / '.env.example').read_text()
    key = next(line.split('=', 1)[1] for line in example.splitlines() if line.startswith('DJANGO_SECRET_KEY='))
    res = _load_settings(DJANGO_SECRET_KEY=key)
    assert res.returncode != 0 and 'placeholder' in res.stderr


def test_production_does_not_add_wildcard_hosts():
    res = _load_settings(DJANGO_DEBUG='False', DJANGO_SECRET_KEY='x' * 60, DJANGO_ALLOWED_HOSTS='api.example.com')
    assert res.returncode == 0, res.stderr
    assert "'api.example.com'" in res.stdout
    assert 'vercel' not in res.stdout and 'onrender' not in res.stdout and 'testserver' not in res.stdout
    assert 'CompressedManifestStaticFilesStorage' in res.stdout


def test_production_enables_https_hardening():
    code = ("import core.settings as s; print(s.SECURE_SSL_REDIRECT, s.SECURE_HSTS_SECONDS, "
            "s.SESSION_COOKIE_SECURE, s.CSRF_COOKIE_SECURE)")
    base = {k: v for k, v in os.environ.items() if not k.startswith(('DJANGO_', 'DATABASE_URL'))}
    base.update(DB_ENGINE='sqlite', DJANGO_DEBUG='False', DJANGO_SECRET_KEY='y' * 60, DJANGO_ALLOWED_HOSTS='a.example.com')
    res = subprocess.run([sys.executable, '-c', code], cwd=BACKEND, env=base, capture_output=True, text=True)
    assert res.stdout.split() == ['True', '3600', 'True', 'True'], res.stderr
