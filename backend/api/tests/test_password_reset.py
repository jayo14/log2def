import re

import pytest
from django.contrib.auth.models import User
from django.core import mail
from rest_framework.test import APIClient

PW = "N3w-Str0ng-pass!"


@pytest.fixture
def user(db):
    return User.objects.create_user("reset_u", "reset@example.com", "Old-Str0ng-pass!")


def _request(email):
    return APIClient().post("/api/auth/password-reset/", {"email": email}, format="json")


def test_response_never_contains_token_and_is_uniform(user):
    known = _request("reset@example.com")
    unknown = _request("nobody@example.com")
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert "token" not in known.content.decode().lower()


def test_token_is_only_emailed_and_works_once(user):
    _request("reset@example.com")
    assert len(mail.outbox) == 1 and mail.outbox[0].to == ["reset@example.com"]
    token = re.search(r"token=(\S+)", mail.outbox[0].body).group(1)
    from urllib.parse import unquote
    token = unquote(token)
    c = APIClient()
    ok = c.post("/api/auth/password-reset/confirm/", {"token": token, "password": PW, "password_confirm": PW}, format="json")
    assert ok.status_code == 200
    user.refresh_from_db()
    assert user.check_password(PW)
    again = c.post("/api/auth/password-reset/confirm/", {"token": token, "password": "Other-Str0ng-pass!", "password_confirm": "Other-Str0ng-pass!"}, format="json")
    assert again.status_code == 400


def test_garbage_token_rejected(user):
    r = APIClient().post("/api/auth/password-reset/confirm/", {"token": "abc.def", "password": PW, "password_confirm": PW}, format="json")
    assert r.status_code == 400
