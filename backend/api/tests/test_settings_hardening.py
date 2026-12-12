from django.conf import settings


def test_cors_is_not_open_with_credentials():
    assert settings.CORS_ALLOW_CREDENTIALS is False
    assert settings.CORS_ALLOW_ALL_ORIGINS is False
