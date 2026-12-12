from unittest import mock

import pytest
import requests
from django.test import override_settings

from api import ai_provider


@override_settings(GEMINI_API_KEY="SECRET-KEY-123", AI_API_KEY="")
def test_gemini_key_sent_in_header_and_never_in_error():
    boom = requests.ConnectionError("failed for url: https://x/?key=SECRET-KEY-123")
    with mock.patch.object(ai_provider.requests, "post", side_effect=boom) as post:
        with pytest.raises(ai_provider.AIProviderUnavailableError) as err:
            ai_provider.generate_gemini_content("hi")
    assert "SECRET-KEY-123" not in str(err.value)
    url = post.call_args.args[0]
    assert "key=" not in url
    assert post.call_args.kwargs["headers"]["x-goog-api-key"] == "SECRET-KEY-123"
