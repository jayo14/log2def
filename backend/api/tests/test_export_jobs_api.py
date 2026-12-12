from datetime import timedelta
from unittest import mock

import pytest
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APIClient

from api.models import ExportJob, Report, ReportProject


@pytest.fixture
def setup(db):
    user = User.objects.create_user('ex_u', 'ex@example.com', 'pw-Str0ng-pass!')
    project = ReportProject.objects.create(user=user, title='P', tier='pro')
    Report.objects.create(project=project, version=1)
    client = APIClient()
    client.force_authenticate(user)
    return client, project


def _url(project, extra=''):
    return f'/api/projects/{project.id}/export/status/?format=pdf{extra}'


def test_trigger_creates_job_and_dispatches(setup):
    client, project = setup
    with mock.patch('api.views.dispatch') as dispatch:
        data = client.get(_url(project, '&trigger=true')).json()
    job = ExportJob.objects.get(project=project)
    assert data['status'] == 'queued' and data['download_url'] is None
    dispatch.assert_called_once()
    assert dispatch.call_args.args[1] == job.id


def test_active_job_is_not_duplicated(setup):
    client, project = setup
    ExportJob.objects.create(project=project, fmt='pdf', status='processing')
    with mock.patch('api.views.dispatch') as dispatch:
        data = client.get(_url(project, '&trigger=true')).json()
    assert data['status'] == 'processing'
    dispatch.assert_not_called()
    assert ExportJob.objects.count() == 1


def test_ready_job_returns_signed_url_but_stale_job_does_not(setup):
    client, project = setup
    job = ExportJob.objects.create(project=project, fmt='pdf', status='ready', progress_percent=100)
    assert '/export/download/' in client.get(_url(project)).json()['download_url']
    Report.objects.filter(project=project).update(updated_at=timezone.now() + timedelta(minutes=5))
    data = client.get(_url(project)).json()
    assert data['status'] == 'idle' and data['download_url'] is None


def test_interrupted_job_is_marked_failed(setup):
    client, project = setup
    job = ExportJob.objects.create(project=project, fmt='pdf', status='processing')
    ExportJob.objects.filter(id=job.id).update(updated_at=timezone.now() - timedelta(hours=1))
    data = client.get(_url(project)).json()
    assert data['status'] == 'failed' and 'interrupted' in data['error']
