from django.urls import path
from . import views

urlpatterns = [
    path('sos/trigger/', views.trigger_sos, name='trigger_sos'),
    path('sos/alerts/', views.get_alerts, name='get_alerts'),
    path('sos/receive/', views.receive_sos, name='receive_sos'),
    path('contacts/', views.emergency_contacts, name='emergency_contacts'),
    path('contacts/<int:pk>/delete/', views.delete_contact, name='delete_contact'),
    path('active-hours/', views.active_hours, name='active_hours'),
    path('sos/<int:pk>/resolve/', views.resolve_sos, name='resolve_sos'),
]