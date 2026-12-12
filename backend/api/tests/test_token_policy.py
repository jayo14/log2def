import pytest
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.test import APIClient

PW = "Old-Str0ng-pass!"


@pytest.fixture
def user(db):
    return User.objects.create_user("tok_u", "tok@example.com", PW)


def _login(client):
    return client.post("/api/auth/login/", {"username": "tok_u", "password": PW}, format="json").json()


def test_lifetimes_are_short_and_rotating():
    assert settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds() <= 3600
    assert settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].days <= 14
    assert settings.SIMPLE_JWT["ROTATE_REFRESH_TOKENS"] and settings.SIMPLE_JWT["BLACKLIST_AFTER_ROTATION"]


def test_refresh_rotates_and_old_refresh_is_dead(user):
    c = APIClient()
    tokens = _login(c)
    first = c.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json")
    assert first.status_code == 200 and first.json()["refresh"] != tokens["refresh"]
    replay = c.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json")
    assert replay.status_code == 401


def test_logout_blacklists_refresh_token(user):
    c = APIClient()
    tokens = _login(c)
    assert c.post("/api/auth/logout/", {"refresh": tokens["refresh"]}, format="json").status_code == 200
    assert c.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json").status_code == 401


def test_password_reset_revokes_existing_sessions(user):
    from api.password_reset import make_reset_token
    c = APIClient()
    tokens = _login(c)
    new = "N3w-Str0ng-pass!"
    r = c.post("/api/auth/password-reset/confirm/", {"token": make_reset_token(user), "password": new, "password_confirm": new}, format="json")
    assert r.status_code == 200
    assert c.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]}, format="json").status_code == 401
