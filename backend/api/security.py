import os
import re
import uuid
import zipfile
from html import escape
from html.parser import HTMLParser
from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils.text import get_valid_filename

# Magic byte signatures
MAGIC_SIGNATURES = {
    'pdf': [b'%PDF-'],
    'png': [b'\x89PNG\r\n\x1a\n'],
    'jpeg': [b'\xff\xd8\xff'],
    'docx': [b'PK\x03\x04', b'PK\x05\x06', b'PK\x07\x08'],
    'doc': [b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1'],
    'bmp': [b'BM'],
    'tiff': [b'II*\x00', b'MM\x00*'],
}



def is_within_media_root(path) -> bool:
    """True only if `path` resolves to a location inside MEDIA_ROOT (not a sibling with a shared prefix)."""
    from pathlib import Path
    from django.conf import settings
    try:
        return Path(os.path.realpath(str(path))).is_relative_to(Path(os.path.realpath(str(settings.MEDIA_ROOT))))
    except (OSError, ValueError):
        return False


def get_safe_upload_filename(original_filename: str) -> str:
    """
    Generates a cryptographically randomized, sanitized filename
    preserving only valid, normalized extension. Prevents path traversal.
    """
    clean_name = get_valid_filename(os.path.basename(original_filename))
    ext = os.path.splitext(clean_name)[1].lower()
    safe_token = uuid.uuid4().hex
    return f"{safe_token}{ext}"


def validate_file_content(file_obj) -> str:
    """
    Inspects actual file bytes to detect the real file type,
    preventing extension spoofing (e.g., .exe or .sh renamed to .pdf).
    Returns verified type ('pdf', 'image', 'docx').
    Raises ValidationError if invalid or suspicious.
    """
    max_bytes = settings.MAX_UPLOAD_SIZE_BYTES
    if file_obj.size > max_bytes:
        raise ValidationError(f"File size exceeds the {max_bytes // (1024 * 1024)}MB upload limit.")

    pos = file_obj.tell()
    file_obj.seek(0)
    header = file_obj.read(32)
    file_obj.seek(pos)

    if not header:
        raise ValidationError("Uploaded file is empty.")

    # Check PDF
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['pdf']):
        return 'pdf'

    # Check PNG
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['png']):
        return 'image'

    # Check JPEG
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['jpeg']):
        return 'image'

    # Check WebP (RIFF....WEBP)
    if header.startswith(b'RIFF') and len(header) >= 12 and header[8:12] == b'WEBP':
        return 'image'

    # Check BMP or TIFF
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['bmp']) or any(header.startswith(sig) for sig in MAGIC_SIGNATURES['tiff']):
        return 'image'

    # Check Legacy DOC (OLE Compound Document)
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['doc']):
        return 'doc'

    # Check DOCX (Zip archive containing word/document.xml)
    if any(header.startswith(sig) for sig in MAGIC_SIGNATURES['docx']):
        try:
            file_obj.seek(0)
            with zipfile.ZipFile(file_obj, 'r') as zf:
                infos = zf.infolist()
                if len(infos) > settings.MAX_DOCX_ENTRIES:
                    raise ValidationError("Document archive has too many entries.")
                if sum(i.file_size for i in infos) > settings.MAX_DOCX_UNCOMPRESSED_BYTES:
                    raise ValidationError("Document expands to an unreasonable size.")
                if any(i.filename.startswith('word/') for i in infos):
                    return 'docx'
        except ValidationError:
            raise
        except Exception:
            pass
        finally:
            file_obj.seek(pos)

    # Check Plain Text / Markdown
    file_name = getattr(file_obj, 'name', '') or ''
    ext = os.path.splitext(file_name)[1].lower()
    if ext in ['.txt', '.text', '.md', '.markdown', '.log']:
        try:
            file_obj.seek(0)
            sample = file_obj.read(4096)
            file_obj.seek(pos)
            if b'\x00' not in sample:
                sample.decode('utf-8', errors='replace')
                return 'text'
        except Exception:
            pass

    raise ValidationError(
        f"File content does not match allowed document types (PDF, Word DOCX/DOC, TXT/MD, JPG, PNG, WEBP). "
        f"Detected signature does not validate for extension '{ext}'."
    )


class HTMLSanitizer(HTMLParser):
    """
    Allowlist HTML sanitizer. Text and attribute values are always escaped,
    disallowed tags are dropped (their text is kept, escaped), and the content
    of script/style/iframe-like elements is discarded entirely.
    """
    ALLOWED_TAGS = {
        'p', 'div', 'span', 'br', 'hr',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
        'ul', 'ol', 'li', 'blockquote',
        'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'
    }
    VOID_TAGS = {'br', 'hr'}
    DROP_CONTENT_TAGS = {'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template'}
    ALLOWED_ATTRS = {'style', 'class', 'colspan', 'rowspan'}
    ALLOWED_STYLE_PROPS = {
        'text-align', 'font-weight', 'font-style', 'text-decoration',
        'margin-left', 'padding-left', 'list-style-type',
    }
    _SAFE_STYLE_VALUE = re.compile(r'^[a-zA-Z0-9\s.%#,-]+$')
    _SAFE_CLASS = re.compile(r'^[\w\s-]*$')

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.result = []
        self._skip_depth = 0
        self._open = []

    @classmethod
    def _clean_style(cls, value):
        kept = []
        for decl in (value or '').split(';'):
            if ':' not in decl:
                continue
            prop, val = (p.strip() for p in decl.split(':', 1))
            if prop.lower() in cls.ALLOWED_STYLE_PROPS and cls._SAFE_STYLE_VALUE.match(val):
                kept.append(f'{prop.lower()}: {val}')
        return '; '.join(kept)

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag in self.DROP_CONTENT_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth or tag not in self.ALLOWED_TAGS:
            return
        clean_attrs = []
        for name, val in attrs:
            name = (name or '').lower()
            val = val or ''
            if name not in self.ALLOWED_ATTRS:
                continue
            if name == 'style':
                val = self._clean_style(val)
            elif name == 'class' and not self._SAFE_CLASS.match(val):
                continue
            elif name in ('colspan', 'rowspan') and not val.isdigit():
                continue
            if val:
                clean_attrs.append(f'{name}="{escape(val, quote=True)}"')
        attrs_str = f" {' '.join(clean_attrs)}" if clean_attrs else ""
        self.result.append(f"<{tag}{attrs_str}>")
        if tag not in self.VOID_TAGS:
            self._open.append(tag)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in self.DROP_CONTENT_TAGS:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth or tag in self.VOID_TAGS or tag not in self._open:
            return
        while self._open:
            top = self._open.pop()
            self.result.append(f"</{top}>")
            if top == tag:
                break

    def handle_data(self, data):
        if not self._skip_depth:
            self.result.append(escape(data, quote=False))

    def get_clean_html(self) -> str:
        while self._open:
            self.result.append(f"</{self._open.pop()}>")
        return ''.join(self.result)


def sanitize_html(raw_html: str) -> str:
    """
    Sanitizes HTML content by stripping disallowed tags and dangerous attributes.
    """
    if not raw_html:
        return ""
    parser = HTMLSanitizer()
    parser.feed(raw_html)
    return parser.get_clean_html()


def wrap_untrusted_prompt_input(content: str, label: str = "STUDENT_UNTRUSTED_CONTENT") -> str:
    """
    Wraps untrusted student text inside strict boundary tags
    to prevent prompt injection and instruction overrides.
    """
    clean_content = content.replace("<<<", "").replace(">>>", "")
    return f"\n<<<{label}>>>\n{clean_content}\n<<<END_{label}>>>\n"


from rest_framework.throttling import ScopedRateThrottle


class AuthRateThrottle(ScopedRateThrottle):
    scope = 'auth'


class HeavyGenerationRateThrottle(ScopedRateThrottle):
    scope = 'heavy_generation'


class UploadRateThrottle(ScopedRateThrottle):
    scope = 'uploads'

