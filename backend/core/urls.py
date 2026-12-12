from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.views import (
    SpectacularAPIView, 
    SpectacularSwaggerView, 
    SpectacularRedocView
)

@csrf_exempt
def health_check(request):
    """Ultra-fast, zero-overhead health check endpoint for keep-alive pings and frontend warmup."""
    if request.method == 'HEAD':
        return HttpResponse(status=200)
    return JsonResponse({'status': 'ok', 'service': 'log2def-backend'})

urlpatterns = [
    # Health checks (root, /health, /api/health - trailing-slash agnostic)
    path('', health_check, name='root-health-check'),
    path('health/', health_check, name='health-check'),
    path('health', health_check),
    path('api/health/', health_check, name='api-health-check'),
    path('api/health', health_check),

    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
    
    # OpenAPI Schema & Documentation at /docs (Swagger)
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('docs', SpectacularSwaggerView.as_view(url_name='schema')),
    path('redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]

from api.views import OrganogramMediaView
urlpatterns += [
    path('media/organograms/<str:filename>', OrganogramMediaView.as_view(), name='organogram-media'),
]

import re as _re
from django.http import Http404
from django.views.static import serve as _static_serve

# Only unguessable (uuid-named) uploads and public assets may be fetched without
# authentication, because <img> tags cannot send a Bearer header. Exports and
# guidelines have predictable names and must go through authenticated endpoints.
_PUBLIC_MEDIA = _re.compile(
    r'^(organograms/[\w.-]+|projects/\d+/(report-images|sources)/[0-9a-f]{32}\.\w+)$'
)


def public_media(request, path):
    if not _PUBLIC_MEDIA.match(path):
        raise Http404('Not found')
    return _static_serve(request, path, document_root=settings.MEDIA_ROOT)


from django.urls import re_path
urlpatterns += [
    re_path(r'^media/(?P<path>.*)$', public_media),
]
