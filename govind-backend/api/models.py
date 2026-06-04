from django.db import models

class EmergencyContact(models.Model):
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)
    relation = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.phone}"

class SOSAlert(models.Model):
    latitude = models.FloatField()
    longitude = models.FloatField()
    alert_type = models.CharField(max_length=20)
    timestamp = models.DateTimeField(auto_now_add=True)
    is_resolved = models.BooleanField(default=False)

    def __str__(self):
        return f"SOS at {self.timestamp}"

class ActiveHours(models.Model):
    start_time = models.TimeField()
    end_time = models.TimeField()
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Active: {self.start_time} to {self.end_time}"