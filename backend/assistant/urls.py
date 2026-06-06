from django.urls import path
from . import views

urlpatterns = [
    path("my-assistant/chat/", views.ChatView.as_view(), name="chat"),
]
