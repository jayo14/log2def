import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from api.models import ReportProject


@pytest.mark.django_db
def test_clients_cannot_create_payment_orders():
    user = User.objects.create_user("po_user", "po@example.com", "pw-Str0ng-pass!")
    project = ReportProject.objects.create(user=user, title="P")
    client = APIClient()
    client.force_authenticate(user)
    url = f"/api/projects/{project.id}/payments/"
    resp = client.post(url, {"order_type": "digital", "amount": "1.00", "transaction_reference": "X1"}, format="json")
    assert resp.status_code == 405
    assert client.get(url).status_code == 200
