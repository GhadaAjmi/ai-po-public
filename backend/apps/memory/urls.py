from django.urls import path

from .views import ChatView, MemoryStatsView

urlpatterns = [
    path("chat/", ChatView.as_view(), name="memory-chat"),
    path("stats/", MemoryStatsView.as_view(), name="memory-stats"),
]