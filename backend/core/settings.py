import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv
from django.core.exceptions import ImproperlyConfigured

# Build paths inside the project: BASE_DIR is backend directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env file from backend or root
load_dotenv(BASE_DIR / '.env')
load_dotenv(BASE_DIR.parent / '.env')

# Off unless asked for, and never on Render (which sets RENDER=true): debug error
# pages show code and settings to anyone who visits.
DEBUG = (
    os.getenv('DJANGO_DEBUG', 'False').strip().lower() in ('true', '1', 'yes')
    and os.getenv('RENDER', '').strip().lower() != 'true'
)

SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', '').strip()
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = 'django-insecure-dev-only-local-secret-key-replace-in-env'
    else:
        raise ImproperlyConfigured(
            'DJANGO_SECRET_KEY must be set. For local development, set DJANGO_DEBUG=True instead.'
        )
elif not DEBUG and any(word in SECRET_KEY.lower() for word in ('insecure', 'change-this')):
    raise ImproperlyConfigured('DJANGO_SECRET_KEY looks like a development placeholder; set a real secret.')

raw_allowed_hosts = os.getenv(
    'DJANGO_ALLOWED_HOSTS',
    '*' if DEBUG else 'localhost,127.0.0.1'
).strip()

if raw_allowed_hosts == '*' and DEBUG:
    ALLOWED_HOSTS = ['*']
else:
    ALLOWED_HOSTS = [h.strip() for h in raw_allowed_hosts.split(',') if h.strip() and h.strip() != '*']
    render_host = os.getenv('RENDER_EXTERNAL_HOSTNAME')
    if render_host and render_host not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(render_host)


INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third-party apps
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'drf_spectacular',
    # Local apps
    'api',
]

MIDDLEWARE = [
    'core.health_middleware.HealthCheckMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'
APPEND_SLASH = False

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'

# Database configuration: pulled strictly from environment / .env
import sys

is_migration_command = any(cmd in sys.argv for cmd in ['migrate', 'makemigrations', 'showmigrations', 'sqlmigrate', 'test', 'evaluate_scorecard', 'shell'])

if is_migration_command:
    DATABASE_URL = os.getenv('DATABASE_URL_UNPOOLED') or os.getenv('DATABASE_URL_INTERNAL') or os.getenv('DATABASE_URL', '').replace('-pooler', '').strip()
else:
    DATABASE_URL = os.getenv('DATABASE_URL_POOLED') or os.getenv('DATABASE_URL_INTERNAL') or os.getenv('DATABASE_URL', '').strip()

DB_ENGINE = os.getenv('DB_ENGINE', '').strip().lower()

if DB_ENGINE == 'sqlite':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / os.getenv('SQLITE_DB_NAME', 'db.sqlite3'),
        }
    }
elif DATABASE_URL:
    import urllib.parse as urlparse
    url = urlparse.urlparse(DATABASE_URL)
    query_params = dict(urlparse.parse_qsl(url.query))
    
    db_options = {}
    if 'sslmode' in query_params:
        db_options['sslmode'] = query_params['sslmode']
    elif 'neon.tech' in (url.hostname or '') or 'rumptycloud.com' in (url.hostname or ''):
        db_options['sslmode'] = 'require'
        
    if 'channel_binding' in query_params:
        db_options['channel_binding'] = query_params['channel_binding']

    # Keepalives to prevent cloud proxy dropping idle SSL connections and timeout
    db_options.update({
        'keepalives': 1,
        'keepalives_idle': 30,
        'keepalives_interval': 10,
        'keepalives_count': 5,
        'connect_timeout': 10,
    })

    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': url.path[1:] if url.path.startswith('/') else url.path,
            'USER': urlparse.unquote(url.username or ''),
            'PASSWORD': urlparse.unquote(url.password or ''),
            'HOST': url.hostname or '',
            'PORT': url.port or 5432,
            'OPTIONS': db_options,
            'CONN_MAX_AGE': int(os.getenv('CONN_MAX_AGE', '60')),
            'CONN_HEALTH_CHECKS': True,
        }
    }
elif os.getenv('DB_NAME'):
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': os.getenv('DB_NAME'),
            'USER': os.getenv('DB_USER', 'postgres'),
            'PASSWORD': os.getenv('DB_PASSWORD', ''),
            'HOST': os.getenv('DB_HOST', 'localhost'),
            'PORT': os.getenv('DB_PORT', '5432'),
        }
    }
elif DB_ENGINE == 'sqlite':
    # Only enabled if DB_ENGINE=sqlite is explicitly requested in the environment
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / os.getenv('SQLITE_DB_NAME', 'db.sqlite3'),
        }
    }
else:
    raise RuntimeError(
        "No PostgreSQL database configuration found. Please provide DATABASE_URL in your .env file."
    )

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
        'OPTIONS': {'min_length': 8},
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Lagos'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'},
}

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# REST Framework Configuration
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_PARSER_CLASSES': (
        'rest_framework.parsers.JSONParser',
        'rest_framework.parsers.FormParser',
        'rest_framework.parsers.MultiPartParser',
    ),
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'anon': '120/minute',
        'user': '300/minute',
        'auth': '30/minute',
        'heavy_generation': '60/minute',
        'uploads': '120/minute',
        'poll': '120/minute',
    },
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}


# --- File Upload & Streaming Configuration (supports 500MB+ files) ---
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024    # 10 MB for non-file request bodies
FILE_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024    # 10 MB in RAM, larger streams to disk
DATA_UPLOAD_MAX_NUMBER_FIELDS = 1000
FILE_UPLOAD_PERMISSIONS = 0o644

# Spectacular OpenAPI / Swagger Settings
SPECTACULAR_SETTINGS = {
    'TITLE': 'Log2Def API',
    'DESCRIPTION': 'AI-powered SIWES Logbook-to-Defence Platform REST API for LASUSTECH and Nigerian institutions.',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'COMPONENT_SPLIT_REQUEST': True,
    'ENUM_NAME_OVERRIDES': {
        'ProjectStatusEnum': 'api.models.ReportProject.STATUS_CHOICES',
        'DocumentTypeEnum': 'api.models.SourceDocument.TYPE_CHOICES',
        'DocumentStatusEnum': 'api.models.SourceDocument.STATUS_CHOICES',
        'PageStatusEnum': 'api.models.ExtractedPage.STATUS_CHOICES',
        'DefenceCategoryEnum': 'api.models.DefenceQuestion.CATEGORY_CHOICES',
        'MasteryStatusEnum': 'api.models.DefenceQuestion.MASTERY_CHOICES',
    },
}

# SimpleJWT Settings
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_ACCESS_MINUTES', '30'))),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=int(os.getenv('JWT_REFRESH_DAYS', '14'))),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS Configuration
# Auth uses a Bearer header (no cookies), so credentialed CORS is not needed.
def _env_list(name):
    return [v.strip() for v in os.getenv(name, '').split(',') if v.strip()]


CORS_ALLOW_ALL_ORIGINS = os.getenv('CORS_ALLOW_ALL_ORIGINS', 'False').lower() in ('true', '1', 'yes')
CORS_ALLOW_CREDENTIALS = False
CORS_ALLOWED_ORIGINS = _env_list('CORS_ALLOWED_ORIGINS') or [
    os.getenv('FRONTEND_URL', 'http://localhost:3000').strip().rstrip('/'),
]
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^http://localhost:\d+$",
    r"^http://127\.0\.0\.1:\d+$",
] if DEBUG else []

# AI Provider Configuration
AI_PROVIDER = os.getenv('AI_PROVIDER', 'gemini')
AI_API_KEY = os.getenv('AI_API_KEY', '')
AI_MODEL = os.getenv('AI_MODEL', 'gpt-4o-mini')
AI_BASE_URL = os.getenv('AI_BASE_URL', '')

# Google Gemini Flash Configuration
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', os.getenv('AI_API_KEY', ''))
GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-flash-lite-latest')

# External binary configuration (LibreOffice for PDF exports & Tesseract for OCR)
import shutil
LIBREOFFICE_PATH = os.getenv('LIBREOFFICE_PATH') or shutil.which('libreoffice') or '/usr/bin/libreoffice'
TESSERACT_CMD = os.getenv('TESSERACT_CMD') or shutil.which('tesseract') or '/usr/bin/tesseract'

# File Upload Limits (per file; override with MAX_UPLOAD_MB)
MAX_UPLOAD_SIZE_BYTES = int(os.getenv('MAX_UPLOAD_MB', '25')) * 1024 * 1024
# Decompressed-size / entry-count caps for DOCX (zip) uploads
MAX_DOCX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024
MAX_DOCX_ENTRIES = 2000
# Reject decompression-bomb images (Pillow raises above 2x this many pixels)
MAX_IMAGE_PIXELS = 50_000_000

# Reverse Proxy & Cloud Deployment Headers (Render, Railway, Fly, Heroku, AWS)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
USE_X_FORWARDED_HOST = os.getenv('USE_X_FORWARDED_HOST', 'False').lower() in ('true', '1', 'yes')
USE_X_FORWARDED_PORT = USE_X_FORWARDED_HOST

CSRF_TRUSTED_ORIGINS_RAW = os.getenv('CSRF_TRUSTED_ORIGINS', '')
if CSRF_TRUSTED_ORIGINS_RAW:
    CSRF_TRUSTED_ORIGINS = [origin.strip() for origin in CSRF_TRUSTED_ORIGINS_RAW.split(',') if origin.strip()]
else:
    CSRF_TRUSTED_ORIGINS = [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:8000',
        'http://127.0.0.1:8000',
        'https://*.onrender.com',
        'https://*.railway.app',
        'https://*.fly.dev',
        'https://log2def.vercel.app',
        'https://*.vercel.app',
    ]

# Security Hardening & Headers
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'

if not DEBUG:
    CSRF_COOKIE_SECURE = True
    SESSION_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = os.getenv('DJANGO_SECURE_SSL_REDIRECT', 'True').lower() in ('true', '1')
    # Start low; raise (and add INCLUDE_SUBDOMAINS/PRELOAD) once HTTPS is confirmed everywhere.
    SECURE_HSTS_SECONDS = int(os.getenv('DJANGO_HSTS_SECONDS', '3600'))
    SECURE_REFERRER_POLICY = 'same-origin'

# Object Storage (S3-compatible: Rumpty Cloud / Neon / AWS) Configuration
AWS_ENDPOINT_URL_S3 = os.getenv('AWS_ENDPOINT_URL_S3', '').strip()
AWS_ACCESS_KEY_ID = os.getenv('AWS_ACCESS_KEY_ID', '').strip()
AWS_SECRET_ACCESS_KEY = os.getenv('AWS_SECRET_ACCESS_KEY', '').strip()
AWS_REGION = os.getenv('AWS_REGION', 'olas-closet').strip()
S3_BUCKET = os.getenv('S3_BUCKET', '').strip()
S3_PUBLIC_URL = os.getenv('S3_PUBLIC_URL', '').strip()

# --- Squad Payment Gateway Configuration ---
SQUAD_SECRET_KEY = os.getenv('SQUAD_SECRET_KEY', '').strip()
SQUAD_PUBLIC_KEY = os.getenv('SQUAD_PUBLIC_KEY', '').strip()
SQUAD_ENV = os.getenv('SQUAD_ENV', 'sandbox').strip()  # 'sandbox' or 'production'
FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:3000').strip()

# --- Telegram Notification Configuration ---
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '').strip()
TELEGRAM_CHAT_ID = os.getenv('TELEGRAM_CHAT_ID', '').strip()



# --- Email (password reset) ---
# Set RESEND_API_KEY to send through Resend's HTTPS API (Render's free tier blocks SMTP).
# DEFAULT_FROM_EMAIL must use a domain verified in Resend.
RESEND_API_KEY = os.getenv('RESEND_API_KEY', '').strip()
EMAIL_BACKEND = os.getenv(
    'EMAIL_BACKEND',
    'api.email_backends.ResendEmailBackend' if RESEND_API_KEY else 'django.core.mail.backends.console.EmailBackend',
)
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'Log2Def <onboarding@resend.dev>')

# --- Background jobs (RQ on an external Redis) ---
# With REDIS_URL set, OCR and exports run on separate `manage.py run_worker` processes.
# Without it the web process falls back to in-process threads (development / single-box).
REDIS_URL = os.getenv('REDIS_URL', '').strip()
RQ_QUEUE_NAME = os.getenv('RQ_QUEUE_NAME', 'log2def')
RQ_JOB_TIMEOUT = int(os.getenv('RQ_JOB_TIMEOUT', '900'))
