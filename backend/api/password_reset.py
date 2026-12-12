from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.contrib.auth.models import User


def make_reset_token(user) -> str:
    """Single-use token (invalidated by password change) bound to the user id: '<uidb64>.<token>'."""
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    return f"{uid}.{default_token_generator.make_token(user)}"


def resolve_reset_token(token: str):
    """Return the user for a valid reset token, else None."""
    try:
        uid, raw = (token or '').strip().split('.', 1)
        user = User.objects.get(pk=urlsafe_base64_decode(uid).decode(), is_active=True)
    except (ValueError, TypeError, UnicodeDecodeError, User.DoesNotExist):
        return None
    return user if default_token_generator.check_token(user, raw) else None


def send_password_reset_email(user) -> None:
    from urllib.parse import quote
    link = f"{settings.FRONTEND_URL.rstrip('/')}/login?view=reset&token={quote(make_reset_token(user))}"
    send_mail(
        subject="Reset your Log2Def password",
        message=(
            f"Hello {user.get_short_name() or user.username},\n\n"
            f"Use this link to choose a new password (valid for a limited time):\n{link}\n\n"
            "If you did not request this, you can ignore this email."
        ),
        from_email=None,
        recipient_list=[user.email],
    )
