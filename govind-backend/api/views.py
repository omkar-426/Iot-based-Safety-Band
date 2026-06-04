from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import EmergencyContact, SOSAlert, ActiveHours
from .serializers import EmergencyContactSerializer, SOSAlertSerializer, ActiveHoursSerializer
from django.views.decorators.csrf import csrf_exempt

# sos alert
@api_view(['POST'])
def trigger_sos(request):
    serializer = SOSAlertSerializer(data=request.data)
    if serializer.is_valid():
        alert = serializer.save()
        # notify all contacts
        contacts = EmergencyContact.objects.all()
        contact_list = []
        for contact in contacts:
            contact_list.append({
                'name': contact.name,
                'phone': contact.phone
            })
        return Response({
            'success': True,
            'alert_id': alert.id,
            'message': 'SOS triggered!',
            'notified_contacts': contact_list,
            'location': {
                'lat': alert.latitude,
                'lng': alert.longitude,
                'maps_link': f"https://maps.google.com/?q={alert.latitude},{alert.longitude}"
            }
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# get all sos alerts
@api_view(['GET'])
def get_alerts(request):
    alerts = SOSAlert.objects.all().order_by('-timestamp')
    serializer = SOSAlertSerializer(alerts, many=True)
    return Response(serializer.data)

# emergency contacts
@api_view(['GET', 'POST'])
def emergency_contacts(request):
    if request.method == 'GET':
        contacts = EmergencyContact.objects.all()
        serializer = EmergencyContactSerializer(contacts, many=True)
        return Response(serializer.data)
    if request.method == 'POST':
        serializer = EmergencyContactSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# delete contact
@api_view(['DELETE'])
def delete_contact(request, pk):
    try:
        contact = EmergencyContact.objects.get(pk=pk)
        contact.delete()
        return Response({'success': True, 'message': 'Contact deleted!'})
    except EmergencyContact.DoesNotExist:
        return Response({'error': 'Contact not found!'}, status=status.HTTP_404_NOT_FOUND)

# active hours
@api_view(['GET', 'POST'])
def active_hours(request):
    if request.method == 'GET':
        hours = ActiveHours.objects.last()
        if hours:
            serializer = ActiveHoursSerializer(hours)
            return Response(serializer.data)
        return Response({'start_time': '21:00', 'end_time': '06:00'})
    if request.method == 'POST':
        hours = ActiveHours.objects.last()
        if hours:
            serializer = ActiveHoursSerializer(hours, data=request.data)
        else:
            serializer = ActiveHoursSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# family phone receives SOS
@api_view(['GET'])
def receive_sos(request):
    latest = SOSAlert.objects.filter(
        is_resolved=False
    ).order_by('-timestamp').first()
    if latest:
        serializer = SOSAlertSerializer(latest)
        return Response({
            'sos_active': True,
            'alert': serializer.data,
            'maps_link': f"https://maps.google.com/?q={latest.latitude},{latest.longitude}"
        })
    return Response({'sos_active': False})

@api_view(['POST'])
def resolve_sos(request, pk):
    try:
        alert = SOSAlert.objects.get(pk=pk)
        alert.is_resolved = True
        alert.save()
        return Response({'success': True})
    except SOSAlert.DoesNotExist:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)