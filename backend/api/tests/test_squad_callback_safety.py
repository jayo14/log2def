from unittest import mock

import pytest
from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APIClient

from api.models import PaymentOrder, ReportProject


def _order(status="pending"):
    user = User.objects.create_user("sq_user", "sq@example.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="P")
    return user, project, PaymentOrder.objects.create(
        project=project, user=user, order_type="digital", amount=2000, amount_kobo=200000,
        transaction_reference="L2D_TXN_abc", status=status,
        digital_files_unlocked=(status == "paid"), squad_transaction_reference="L2D_TXN_abc",
    )


@pytest.mark.django_db
def test_failed_replay_does_not_downgrade_paid_order():
    _, _, order = _order("paid")
    failed = {"data": {"transaction_status": "failed", "transaction_ref": "L2D_TXN_abc"}}
    with mock.patch("api.squad_views.verify_transaction", return_value=failed):
        resp = APIClient().get("/api/squad/callback/?transaction_ref=L2D_TXN_abc")
    assert resp.status_code == 302
    order.refresh_from_db()
    assert order.status == "paid" and order.digital_files_unlocked


@override_settings(FRONTEND_URL="https://app.example.com")
@pytest.mark.django_db
def test_foreign_callback_url_is_replaced():
    user, project, _ = _order()
    client = APIClient()
    client.force_authenticate(user)
    checkout = {"checkout_url": "https://pay/x", "transaction_reference": "t"}
    with mock.patch("api.squad_views.initiate_transaction", return_value=checkout) as init:
        client.post(f"/api/projects/{project.id}/squad/initialize/", {"callback_url": "https://evil.example/x"}, format="json")
    assert init.call_args.kwargs["callback_url"] == "https://app.example.com/dashboard/payment-callback"


def _verified(amount, status="success", currency="NGN"):
    return {"data": {"transaction_status": status, "transaction_ref": "L2D_TXN_abc",
                     "transaction_amount": amount, "transaction_currency_id": currency}}


@pytest.mark.django_db
def test_kobo_amount_marks_order_paid_and_unlocks_files():
    _, _, order = _order()
    with mock.patch("api.squad_views.verify_transaction", return_value=_verified(200000)):
        resp = APIClient().get("/api/squad/callback/?transaction_ref=L2D_TXN_abc")
    assert resp.status_code == 302 and "payment-success" in resp["Location"]
    order.refresh_from_db()
    assert order.status == "paid" and order.digital_files_unlocked


@pytest.mark.django_db
@pytest.mark.parametrize("amount", [2000, 100000, None, "abc"])
def test_wrong_or_missing_amount_goes_to_review(amount):
    _, _, order = _order()
    with mock.patch("api.squad_views.verify_transaction", return_value=_verified(amount)):
        resp = APIClient().get("/api/squad/callback/?transaction_ref=L2D_TXN_abc")
    assert "amount_mismatch" in resp["Location"]
    order.refresh_from_db()
    assert order.status == "review_required" and not order.digital_files_unlocked


@pytest.mark.django_db
def test_webhook_kobo_amount_accepted_with_valid_signature():
    import hashlib, hmac, json
    from django.test import override_settings
    _, _, order = _order()
    body = json.dumps({"Event": "charge_successful", "TransactionRef": "L2D_TXN_abc",
                       "Body": {"transaction_ref": "L2D_TXN_abc", "transaction_status": "success",
                                "amount": 200000, "currency": "NGN"}}).encode()
    key = "sk_test"
    sig = hmac.new(key.encode(), body, hashlib.sha512).hexdigest()
    with mock.patch("api.squad_service.SQUAD_SECRET_KEY", key):
        resp = APIClient().post("/api/squad/webhook/", data=body, content_type="application/json",
                                HTTP_X_SQUAD_ENCRYPTED_BODY=sig)
    assert resp.status_code == 200, resp.content
    order.refresh_from_db()
    assert order.status == "paid"


def _signed_webhook(key="sk_test", ref="L2D_TXN_abc", amount=200000):
    import hashlib, hmac, json
    body = json.dumps({"Event": "charge_successful", "TransactionRef": ref,
                       "Body": {"transaction_ref": ref, "transaction_status": "success",
                                "amount": amount, "currency": "NGN"}}).encode()
    return body, hmac.new(key.encode(), body, hashlib.sha512).hexdigest()


def _post(body, sig):
    with mock.patch("api.squad_service.SQUAD_SECRET_KEY", "sk_test"):
        return APIClient().post("/api/squad/webhook/", data=body, content_type="application/json",
                                HTTP_X_SQUAD_ENCRYPTED_BODY=sig)


@pytest.mark.django_db
def test_webhook_redelivery_is_duplicate_after_success():
    _order()
    body, sig = _signed_webhook()
    assert _post(body, sig).json()["status"] == "paid"
    assert _post(body, sig).json()["status"] == "duplicate"


@pytest.mark.django_db
def test_webhook_retried_when_first_attempt_crashed_midway():
    from api.models import SquadWebhookEvent
    _, _, order = _order()
    body, sig = _signed_webhook()
    SquadWebhookEvent.objects.create(event_id="L2D_TXN_abc", transaction_reference="L2D_TXN_abc", success=False)
    assert _post(body, sig).json()["status"] == "paid"
    order.refresh_from_db()
    assert order.status == "paid"


@pytest.mark.django_db
def test_webhook_without_reference_rejected():
    import hashlib, hmac, json
    body = json.dumps({"Event": "x", "Body": {}}).encode()
    sig = hmac.new(b"sk_test", body, hashlib.sha512).hexdigest()
    assert _post(body, sig).status_code == 400
