import logging

import requests
from django.conf import settings
from django.core.mail.backends.base import BaseEmailBackend

logger = logging.getLogger(__name__)

RESEND_API_URL = 'https://api.resend.com/emails'


class ResendEmailBackend(BaseEmailBackend):
    """Sends mail through Resend's HTTPS API (works where outbound SMTP is blocked)."""

    def send_messages(self, email_messages):
        api_key = getattr(settings, 'RESEND_API_KEY', '')
        if not api_key:
            if not self.fail_silently:
                raise ValueError('RESEND_API_KEY is not configured.')
            return 0
        sent = 0
        for message in email_messages:
            payload = {
                'from': message.from_email or settings.DEFAULT_FROM_EMAIL,
                'to': list(message.to),
                'subject': message.subject,
                'text': message.body,
            }
            if message.cc:
                payload['cc'] = list(message.cc)
            if message.reply_to:
                payload['reply_to'] = list(message.reply_to)
            try:
                resp = requests.post(
                    RESEND_API_URL, json=payload, timeout=15,
                    headers={'Authorization': f'Bearer {api_key}'},
                )
                resp.raise_for_status()
                sent += 1
            except requests.RequestException as exc:
                status = getattr(getattr(exc, 'response', None), 'status_code', type(exc).__name__)
                logger.error('Resend delivery failed (%s)', status)
                if not self.fail_silently:
                    raise
        return sent
