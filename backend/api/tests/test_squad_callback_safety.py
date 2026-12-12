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
