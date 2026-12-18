from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include

urlpatterns = [

    path('admin/', admin.site.urls),

    path('api/accounts/', include('apps.accounts.urls')),
    path("api/skills/",include("apps.skills.urls")),

    path('api/projects/', include('apps.projects.urls')),

    path('api/backlog/', include('apps.backlog.urls')),

    path('api/documents/', include('apps.documents.urls')),

    path('api/meetings/', include('apps.meetings.urls')),

    path('api/memory/', include('apps.memory.urls')),

    path('api/organizations/', include('apps.organizations.urls')),

    path('api/pipeline/', include('apps.pipeline.urls')),

    path('api/', include('apps.subscriptions.urls')),

]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)