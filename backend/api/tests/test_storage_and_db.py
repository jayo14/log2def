import os
from io import StringIO
from unittest.mock import patch, MagicMock
import django
from django.apps import apps
if not apps.ready:
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
    django.setup()
from django.test import TestCase, override_settings
from django.core.management import call_command
from api.storage import (
    _get_setting,
    get_bucket_name,
    get_public_url,
    get_presigned_url,
    upload_object,
    download_object,
    delete_object,
)


class StorageAndDatabaseTests(TestCase):
    def test_get_setting_fallback(self):
        val = _get_setting('NON_EXISTENT_KEY_12345', 'default_val')
        self.assertEqual(val, 'default_val')

    @override_settings(S3_BUCKET='test-rumpty-bucket')
    def test_get_bucket_name_from_settings(self):
        self.assertEqual(get_bucket_name(), 'test-rumpty-bucket')

    @override_settings(S3_PUBLIC_URL='https://assets.rumptycloud.app/projects/test-proj/test-bucket')
    def test_get_public_url_with_prefix(self):
        url = get_public_url('reports/siwes_report.pdf')
        expected = 'https://assets.rumptycloud.app/projects/test-proj/test-bucket/reports/siwes_report.pdf'
        self.assertEqual(url, expected)

    @override_settings(S3_PUBLIC_URL='')
    @patch('api.storage.get_s3_client')
    def test_get_presigned_url_fallback(self, mock_client):
        mock_s3 = MagicMock()
        mock_s3.generate_presigned_url.return_value = 'https://s3.rumptycloud.com/presigned'
        mock_client.return_value = mock_s3

        url = get_presigned_url('test.pdf')
        self.assertEqual(url, 'https://s3.rumptycloud.com/presigned')
        mock_s3.generate_presigned_url.assert_called_once()

    @patch('api.storage.get_s3_client')
    def test_upload_object_success(self, mock_client):
        mock_s3 = MagicMock()
        mock_client.return_value = mock_s3

        res = upload_object('key.txt', b'content', content_type='text/plain')
        self.assertTrue(res)
        mock_s3.put_object.assert_called_once()

    @patch('api.storage.get_s3_client')
    def test_download_object_success(self, mock_client):
        mock_s3 = MagicMock()
        mock_body = MagicMock()
        mock_body.read.return_value = b'downloaded data'
        mock_s3.get_object.return_value = {'Body': mock_body}
        mock_client.return_value = mock_s3

        data = download_object('key.txt')
        self.assertEqual(data, b'downloaded data')

    @patch('api.storage.get_s3_client')
    def test_delete_object_success(self, mock_client):
        mock_s3 = MagicMock()
        mock_client.return_value = mock_s3

        res = delete_object('key.txt')
        self.assertTrue(res)
        mock_s3.delete_object.assert_called_once()

    def test_check_storage_command(self):
        out = StringIO()
        call_command('check_storage', stdout=out)
        output = out.getvalue()
        self.assertIn('Diagnosing S3 Object Storage Configuration', output)
        self.assertIn('Endpoint:', output)
        self.assertIn('Bucket:', output)

    def test_report_project_serializer_computed_fields(self):
        from django.contrib.auth.models import User
        from api.models import ReportProject, Report, PaymentOrder
        from api.serializers import ReportProjectSerializer

        user = User.objects.create_user(username='test_proj_user_multi', password='password123')
        try:
            proj = ReportProject.objects.create(
                user=user,
                title='Multi Project Test',
                university_name='LASUSTECH',
                organization_name='Acme Corp'
            )
            serializer = ReportProjectSerializer(proj)
            data = serializer.data
            self.assertEqual(data['title'], 'Multi Project Test')
            self.assertFalse(data['has_report'])
            self.assertFalse(data['is_paid'])
            self.assertEqual(data['report_status'], 'draft')
            self.assertEqual(data['estimated_pages'], 0)

            # Create payment
            PaymentOrder.objects.create(
                project=proj,
                user=user,
                amount=2000,
                status='paid',
                order_type='digital',
                payment_method='card'
            )
            # Create report
            Report.objects.create(
                project=proj,
                title='Report Title',
                estimated_pages=16,
                actual_page_count=16
            )

            proj.refresh_from_db()
            serializer = ReportProjectSerializer(proj)
            data = serializer.data
            self.assertTrue(data['has_report'])
            self.assertTrue(data['is_paid'])
            self.assertEqual(data['estimated_pages'], 16)
            self.assertEqual(data['actual_page_count'], 16)
        finally:
            user.delete()

    def test_migrate_storage_assets_dry_run(self):
        out = StringIO()
        call_command('migrate_storage_assets', '--dry-run', stdout=out)
        output = out.getvalue()
        self.assertIn('Safe S3 Storage Asset Migration', output)
        self.assertIn('Storage Migration Complete', output)

    def test_migrate_db_data_dry_run_dump(self):
        # Create a small temporary dump file
        dump_path = '/tmp/test_dump.sql'
        with open(dump_path, 'w', encoding='utf-8') as f:
            f.write('-- Test SQL dump file\n')
        try:
            out = StringIO()
            call_command('migrate_db_data', '--dump-file', dump_path, '--dry-run', stdout=out)
            output = out.getvalue()
            self.assertIn('Safe Cross-Database Migration', output)
            self.assertIn('Dry Run Mode:     True', output)
            self.assertIn('Ready for import', output)
        finally:
            if os.path.exists(dump_path):
                os.remove(dump_path)


class PrivateUrlTests(__import__('django.test', fromlist=['SimpleTestCase']).SimpleTestCase):
    def test_private_url_is_presigned_and_never_public(self):
        from unittest import mock
        from django.test import override_settings
        from api import storage
        fake = mock.Mock()
        fake.generate_presigned_url.return_value = 'https://s3/presigned?sig=1'
        with override_settings(S3_PUBLIC_URL='https://public.example/bucket'), \
                mock.patch.object(storage, 'get_s3_client', return_value=fake):
            self.assertEqual(storage.get_private_url('projects/1/exports/a.pdf'), 'https://s3/presigned?sig=1')
            self.assertEqual(fake.generate_presigned_url.call_args.kwargs['ExpiresIn'], 900)
            fake.generate_presigned_url.side_effect = RuntimeError('boom')
            self.assertIsNone(storage.get_private_url('projects/1/exports/a.pdf'))
        with override_settings(S3_PUBLIC_URL='https://public.example/bucket'), \
                mock.patch.object(storage, 'get_s3_client', return_value=None):
            self.assertIsNone(storage.get_private_url('projects/1/exports/a.pdf'))
