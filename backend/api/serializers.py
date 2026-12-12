from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from drf_spectacular.utils import extend_schema_field
from .enums import UserTier
from .models import (
    ReportProject, ReportTemplate, SourceDocument, 
    ExtractedPage, LogbookEntry, Report, ReportSection, ReportVersion,
    DefenceQuestion, DefenceSession, StudentProfile, PaymentOrder, Fact, ReportParagraph, ReportImage
)


class UserRegistrationSerializer(serializers.ModelSerializer):
    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=True)
    full_name = serializers.CharField(required=False, write_only=True, allow_blank=True)
    preferred_university = serializers.CharField(
        required=False, write_only=True, allow_blank=True,
        help_text="University selected on the registration form, stored on the student profile"
    )
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'full_name', 'first_name', 'last_name', 'preferred_university', 'password', 'password_confirm')

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "Password fields did not match."})

        email = attrs.get('email', '').strip().lower()
        if not email:
            raise serializers.ValidationError({"email": "Email address is required."})
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError({"email": "A user with this email address already exists."})
        attrs['email'] = email

        # Handle full_name parsing
        full_name = attrs.pop('full_name', '').strip()
        if full_name and not attrs.get('first_name'):
            parts = full_name.split(maxsplit=1)
            attrs['first_name'] = parts[0]
            attrs['last_name'] = parts[1] if len(parts) > 1 else ''

        # Auto-generate unique username if omitted
        if not attrs.get('username'):
            import re
            base_raw = email.split('@')[0]
            base_cleaned = re.sub(r'[^a-zA-Z0-9_]', '_', base_raw)[:25] or 'student'
            candidate = base_cleaned
            idx = 1
            while User.objects.filter(username=candidate).exists():
                candidate = f"{base_cleaned}_{idx}"
                idx += 1
            attrs['username'] = candidate

        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        preferred_university = validated_data.pop('preferred_university', '')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            password=validated_data['password']
        )
        if preferred_university:
            profile, _ = StudentProfile.objects.get_or_create(user=user)
            profile.preferred_university = preferred_university
            profile.save(update_fields=['preferred_university'])
        return user


class UserSerializer(serializers.ModelSerializer):
    preferred_university = serializers.SerializerMethodField()
    tier = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name',
            'preferred_university', 'tier'
        )

    @extend_schema_field(serializers.CharField(allow_blank=True))
    def get_preferred_university(self, obj):
        profile = getattr(obj, 'student_profile', None)
        return profile.preferred_university if profile else ''

    @extend_schema_field(serializers.CharField())
    def get_tier(self, obj):
        profile = getattr(obj, 'student_profile', None)
        return profile.tier if profile else UserTier.BASIC


class ExtractedPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExtractedPage
        fields = '__all__'


class SourceDocumentSerializer(serializers.ModelSerializer):
    extracted_pages = ExtractedPageSerializer(many=True, read_only=True)
    presigned_url = serializers.SerializerMethodField()

    class Meta:
        model = SourceDocument
        fields = '__all__'
        read_only_fields = ('file_size', 'page_count', 'status', 'error_message', 'uploaded_at', 'presigned_url')

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_presigned_url(self, obj):
        if obj.file:
            from .storage import get_presigned_url
            try:
                return get_presigned_url(obj.file.name)
            except Exception:
                return None
        return None


class LogbookEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = LogbookEntry
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')


class FactSerializer(serializers.ModelSerializer):
    source_entry_ids = serializers.PrimaryKeyRelatedField(many=True, read_only=True)

    class Meta:
        model = Fact
        fields = ('id', 'kind', 'text', 'provenance', 'source_entry_ids', 'evidence_quote',
                  'inference_reason', 'status', 'validation_error')
        read_only_fields = fields


class ReportParagraphSerializer(serializers.ModelSerializer):
    fact_ids = serializers.PrimaryKeyRelatedField(source="facts", many=True, read_only=True)
    source_pages = serializers.SerializerMethodField()

    def get_source_pages(self, paragraph):
        return sorted({
            entry.source_page.page_index + 1
            for fact in paragraph.facts.all()
            for entry in fact.source_entry_ids.select_related("source_page").all()
        })

    class Meta:
        model = ReportParagraph
        fields = ("id", "section_key", "order", "text", "student_confirmed", "fact_ids", "source_pages")


class ReportImageSerializer(serializers.ModelSerializer):
    processed_url = serializers.SerializerMethodField()

    class Meta:
        model = ReportImage
        fields = (
            "id", "original_filename", "caption", "placement", "week_number",
            "order", "width", "height", "low_resolution_warning", "processed_url",
            "created_at", "updated_at",
        )
        read_only_fields = ("id", "original_filename", "order", "width", "height", "low_resolution_warning", "processed_url", "created_at", "updated_at")

    def get_processed_url(self, obj):
        if not obj.processed_file:
            return None
        from .storage import get_public_url
        try:
            url = get_public_url(obj.processed_file.name)
            if url:
                return url
        except Exception:
            pass
        return obj.processed_file.url if obj.processed_file else None


class ReportSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportSection
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')


class ReportVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportVersion
        fields = '__all__'
        read_only_fields = ('version_number', 'created_at')


class ReportTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportTemplate
        fields = '__all__'


class ReportSerializer(serializers.ModelSerializer):
    sections = ReportSectionSerializer(many=True, read_only=True)
    versions = ReportVersionSerializer(many=True, read_only=True)
    quality_gate = serializers.SerializerMethodField()

    def get_quality_gate(self, report):
        from .document_quality import evaluate_report_quality, autofix_report_content
        autofix_report_content(report, save=True)
        return evaluate_report_quality(report)

    class Meta:
        model = Report
        fields = '__all__'
        read_only_fields = ('version', 'created_at', 'updated_at', 'docx_file', 'pdf_file', 'last_exported_at')


class DefenceQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DefenceQuestion
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')


class DefenceSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DefenceSession
        fields = '__all__'
        read_only_fields = ('created_at', 'project')


class ReportProjectSerializer(serializers.ModelSerializer):
    industry_department = serializers.CharField(source='placement_department', required=False, allow_blank=True)
    source_documents_count = serializers.IntegerField(source='source_documents.count', read_only=True)
    logbook_entries_count = serializers.IntegerField(source='logbook_entries.count', read_only=True)
    has_report = serializers.SerializerMethodField()
    is_paid = serializers.SerializerMethodField()
    tier = serializers.CharField(source='effective_tier', read_only=True)
    is_pro = serializers.BooleanField(read_only=True)
    report_status = serializers.SerializerMethodField()
    estimated_pages = serializers.SerializerMethodField()
    actual_page_count = serializers.SerializerMethodField()
    docx_url = serializers.SerializerMethodField()
    pdf_url = serializers.SerializerMethodField()

    class Meta:
        model = ReportProject
        fields = '__all__'
        read_only_fields = ('user', 'created_at', 'updated_at', 'guided_intake', 'tier', 'is_pro')

    @extend_schema_field(serializers.BooleanField)
    def get_has_report(self, obj):
        return hasattr(obj, 'report')

    @extend_schema_field(serializers.BooleanField)
    def get_is_paid(self, obj):
        if getattr(obj, 'is_pro', False):
            return True
        return obj.payment_orders.filter(status='paid', digital_files_unlocked=True).exists()

    @extend_schema_field(serializers.CharField)
    def get_report_status(self, obj):
        if not hasattr(obj, 'report'):
            if obj.source_documents.count() == 0:
                return 'draft'
            return 'in_progress'
        rep = obj.report
        if rep.pdf_file or rep.docx_file:
            return 'exported'
        if rep.sections.filter(content__isnull=False).exclude(content='').count() > 0:
            return 'ready'
        return 'draft'

    @extend_schema_field(serializers.IntegerField)
    def get_estimated_pages(self, obj):
        if hasattr(obj, 'report'):
            return obj.report.estimated_pages
        return 0

    @extend_schema_field(serializers.IntegerField(allow_null=True))
    def get_actual_page_count(self, obj):
        if hasattr(obj, 'report'):
            return obj.report.actual_page_count
        return None

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_docx_url(self, obj):
        if not (getattr(obj, 'is_pro', False) or self.get_is_paid(obj)):
            return None
        if hasattr(obj, 'report') and obj.report.docx_file:
            from .storage import get_public_url
            try:
                return get_public_url(obj.report.docx_file.name)
            except Exception:
                return obj.report.docx_file.url if hasattr(obj.report.docx_file, 'url') else None
        return None

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_pdf_url(self, obj):
        if not (getattr(obj, 'is_pro', False) or self.get_is_paid(obj)):
            return None
        if hasattr(obj, 'report') and obj.report.pdf_file:
            from .storage import get_public_url
            try:
                return get_public_url(obj.report.pdf_file.name)
            except Exception:
                return obj.report.pdf_file.url if hasattr(obj.report.pdf_file, 'url') else None
        return None


class ReportProjectDetailSerializer(serializers.ModelSerializer):
    industry_department = serializers.CharField(source='placement_department', required=False, allow_blank=True)
    source_documents = SourceDocumentSerializer(many=True, read_only=True)
    logbook_entries = LogbookEntrySerializer(many=True, read_only=True)
    report = ReportSerializer(read_only=True)
    defence_questions = DefenceQuestionSerializer(many=True, read_only=True)
    tier = serializers.CharField(source='effective_tier', read_only=True)
    is_pro = serializers.BooleanField(read_only=True)
    is_paid = serializers.SerializerMethodField()

    class Meta:
        model = ReportProject
        fields = '__all__'
        read_only_fields = ('user', 'created_at', 'updated_at', 'guided_intake', 'tier', 'is_pro')

    @extend_schema_field(serializers.BooleanField)
    def get_is_paid(self, obj):
        if getattr(obj, 'is_pro', False):
            return True
        return obj.payment_orders.filter(status='paid', digital_files_unlocked=True).exists()


# --- Documentation & Request Helper Serializers ---

class DocumentUploadRequestSerializer(serializers.Serializer):
    file = serializers.FileField(required=False, help_text="Upload scanned or digital file (PDF, JPG, PNG, WEBP, DOCX)")
    text = serializers.CharField(required=False, help_text="Direct typed or pasted logbook notes")
    title = serializers.CharField(required=False, default="Manual Log Note", help_text="Title for typed note")
    file_type = serializers.ChoiceField(
        choices=['pdf', 'image', 'docx', 'note'], 
        required=False, 
        help_text="Optional explicit document type override"
    )
    client_upload_id = serializers.CharField(
        required=False,
        allow_blank=True,
        help_text="Client-side unique upload ID for idempotency"
    )
    page_index = serializers.IntegerField(
        required=False,
        default=0,
        help_text="Explicit sequential order of the document page"
    )


class DocumentOrderItemSerializer(serializers.Serializer):
    id = serializers.IntegerField(help_text="SourceDocument ID")
    page_index = serializers.IntegerField(help_text="New zero-based page index")


class DocumentReorderRequestSerializer(serializers.Serializer):
    order = DocumentOrderItemSerializer(many=True, help_text="List of document IDs and their new page indices")


class ReportGenerateRequestSerializer(serializers.Serializer):
    force_all = serializers.BooleanField(
        required=False, 
        default=False, 
        help_text="Set to true to force regenerate all sections and overwrite student edits"
    )


class BulkVerifyRequestSerializer(serializers.Serializer):
    entry_ids = serializers.ListField(
        child=serializers.IntegerField(), 
        required=False, 
        help_text="Optional list of specific entry IDs to verify. If omitted, all entries are verified."
    )


class SectionUpdateRequestSerializer(serializers.Serializer):
    content = serializers.CharField(required=False, help_text="Updated HTML / rich-text content for the section")
    title = serializers.CharField(required=False, help_text="Updated title for the section")
    expected_updated_at = serializers.CharField(
        required=False,
        allow_blank=True,
        help_text="Timestamp of client section version for optimistic concurrency control"
    )
    force_overwrite = serializers.BooleanField(
        required=False,
        default=False,
        help_text="Set to true to explicitly overwrite concurrent modifications"
    )


class ExportStatusRequestSerializer(serializers.Serializer):
    format = serializers.ChoiceField(choices=['pdf', 'docx'], default='pdf', help_text="Export document format")
    trigger = serializers.BooleanField(required=False, default=False, help_text="Start export job if not already running")


class ExportStatusResponseSerializer(serializers.Serializer):
    project_id = serializers.IntegerField()
    format = serializers.CharField()
    status = serializers.ChoiceField(choices=['idle', 'processing', 'ready', 'failed'])
    progress_percent = serializers.IntegerField()
    download_url = serializers.CharField(allow_null=True)
    filename = serializers.CharField(allow_null=True)
    error = serializers.CharField(allow_null=True)


class DefenceQuestionUpdateRequestSerializer(serializers.Serializer):
    mastery_status = serializers.ChoiceField(
        choices=['unanswered', 'needs_practice', 'confident'], 
        required=False, 
        help_text="Mastery self-assessment rating"
    )
    is_flagged_hard = serializers.BooleanField(
        required=False, 
        help_text="Flag question for prioritized revision"
    )


class ReportVersionCreateRequestSerializer(serializers.Serializer):
    summary = serializers.CharField(
        required=False, 
        default="Manual revision snapshot", 
        help_text="Description or summary of this report revision"
    )


class PresentationSlideSerializer(serializers.Serializer):
    slide_number = serializers.IntegerField()
    title = serializers.CharField()
    subtitle = serializers.CharField(required=False, allow_blank=True)
    bullets = serializers.ListField(child=serializers.CharField(), required=False)
    speaker_notes = serializers.CharField(required=False, allow_blank=True)
    layout = serializers.CharField(required=False, default="bullets")


class PresentationSlidesResponseSerializer(serializers.Serializer):
    slides = serializers.ListField(child=serializers.DictField())
    total_slides = serializers.IntegerField()
    project_title = serializers.CharField()


class PresentationScriptResponseSerializer(serializers.Serializer):
    script = serializers.CharField()
    estimated_duration_minutes = serializers.IntegerField(default=7)
    project_title = serializers.CharField()


class AIStatusResponseSerializer(serializers.Serializer):
    available = serializers.BooleanField()
    provider = serializers.CharField()
    model = serializers.CharField()
    mode = serializers.CharField()
    message = serializers.CharField()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True, help_text="Registered student email address")


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField(required=True, help_text="Cryptographic reset token from email")
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)

    def validate(self, attrs):
        from django.core.signing import TimestampSigner, BadSignature, SignatureExpired
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "Password fields did not match."})

        token = attrs.get('token', '').strip()
        signer = TimestampSigner(salt='password-reset-salt')
        try:
            raw_data = signer.unsign(token, max_age=86400)
            user_id, pw_prefix = raw_data.split(':', 1)
            user = User.objects.get(pk=user_id)
            if user.password[-16:] != pw_prefix:
                raise serializers.ValidationError({"token": "This reset link has already been used."})
            self.user = user
        except SignatureExpired:
            raise serializers.ValidationError({"token": "Password reset link has expired. Please request a new one."})
        except (BadSignature, ValueError, User.DoesNotExist):
            raise serializers.ValidationError({"token": "Invalid or tampered password reset token."})

        return attrs

    def save(self):
        user = self.user
        user.set_password(self.validated_data['password'])
        user.save()
        return user


class PaymentOrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentOrder
        fields = [
            'id', 'project', 'user', 'order_type', 'amount', 'amount_kobo', 'currency',
            'payment_method', 'transaction_reference', 'squad_transaction_reference',
            'order_reference', 'status', 'fulfilment_status',
            'digital_files_unlocked', 'download_count',
            'squad_metadata', 'webhook_received_at', 'paid_at', 'callback_url',
            'recipient_name', 'phone_number', 'campus_location',
            'custom_address', 'delivery_date', 'notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'project', 'user', 'order_type', 'amount', 'amount_kobo', 'currency',
            'payment_method', 'transaction_reference', 'squad_transaction_reference',
            'order_reference', 'status', 'fulfilment_status', 'digital_files_unlocked',
            'download_count', 'squad_metadata', 'webhook_received_at', 'paid_at',
            'callback_url', 'created_at', 'updated_at',
        ]
