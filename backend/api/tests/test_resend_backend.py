from unittest import mock

import pytest
import requests
from django.core.mail import EmailMessage, get_connection
from django.test import override_settings

from api.email_backends import RESEND_API_URL


@override_settings(RESEND_API_KEY="re_test", DEFAULT_FROM_EMAIL="Log2Def <a@b.com>")
def test_sends_via_resend_api():
    conn = get_connection("api.email_backends.ResendEmailBackend")
    with mock.patch("api.email_backends.requests.post") as post:
        n = conn.send_messages([EmailMessage("Hi", "Body", to=["u@example.com"])])
    assert n == 1
    assert post.call_args.args[0] == RESEND_API_URL
    assert post.call_args.kwargs["headers"]["Authorization"] == "Bearer re_test"
    assert post.call_args.kwargs["json"]["to"] == ["u@example.com"]
    assert post.call_args.kwargs["json"]["from"] == "Log2Def <a@b.com>"


@override_settings(RESEND_API_KEY="re_test")
def test_failure_does_not_leak_key_in_logs(caplog):
    conn = get_connection("api.email_backends.ResendEmailBackend", fail_silently=True)
    with mock.patch("api.email_backends.requests.post", side_effect=requests.ConnectionError("boom re_test")):
        assert conn.send_messages([EmailMessage("Hi", "B", to=["u@example.com"])]) == 0
    assert "re_test" not in caplog.text


@override_settings(RESEND_API_KEY="")
def test_missing_key_raises():
    with pytest.raises(ValueError):
        get_connection("api.email_backends.ResendEmailBackend").send_messages([EmailMessage("a", "b", to=["x@y.com"])])
