from rest_framework import serializers
from .models import EmergencyContact, SOSAlert, ActiveHours

class EmergencyContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = '__all__'

class SOSAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = SOSAlert
        fields = '__all__'

class ActiveHoursSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActiveHours
        fields = '__all__'