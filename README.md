# Govind 🛡️ — IoT Based Women Safety System

A low-cost smart wearable safety system that detects tap patterns via Bluetooth and triggers SOS alerts with live GPS location through a React web app connected to a Django REST backend.

## Overview
Govind is an IoT women safety wearable (ESP32-C3, ~₹820) with smart active/inactive hour logic to prevent accidental alerts — 2 taps = SOS in danger hours, 3 taps in safe hours — running fully offline via laptop hotspot.

---

## Project Structure

Govind/
├── govind/              # React Frontend (PWA)
│   ├── src/
│   │   ├── App.js
│   │   └── App.css
│   └── package.json
├── govind-backend/      # Django Backend
│   ├── api/
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── serializers.py
│   ├── govind_server/
│   │   ├── settings.py
│   │   └── urls.py
│   └── manage.py
└── SOS_Bracelet.ino     # Arduino Firmware

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Firmware | Arduino C++ |
| Communication | Bluetooth Low Energy (BLE) |
| Frontend | React.js, Web Bluetooth API, Geolocation API |
| Backend | Python Django, Django REST Framework |
| Database | SQLite3 |
| Network | WiFi Hotspot (Offline) |

---

## Hardware

| Component | Purpose | Cost |
|-----------|---------|------|
| ESP32-C3 SuperMini | Microcontroller + BLE | ₹350 |
| Tactile Push Button | Tap detection | ₹20 |
| 3.7V LiPo Battery | Power supply | ₹200 |
| Silicone Wristband | Housing | ₹200 |
| Jumper Wires | Connections | ₹50 |
| **Total** | | **~₹820** |

---

## Tap Logic
- **1 tap** → Bracelet ON/OFF toggle
- **2 taps** → SOS (during active/danger hours)
- **3 taps** → SOS (during inactive/safe hours)

---

## Setup & Run

### Backend
```bash
cd govind-backend
python -m venv venv
venv\Scripts\activate
pip install django djangorestframework django-cors-headers
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### Frontend
```bash
cd govind
npm install
npm start
```

### Arduino
- Open `SOS_Bracelet.ino` in Arduino IDE
- Board: ESP32C3 Dev Module
- Enable USB CDC on Boot
- Upload!

---

## API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| POST | /api/sos/trigger/ | Trigger SOS alert |
| GET | /api/sos/alerts/ | Get all alerts |
| GET | /api/sos/receive/ | Family phone check |
| GET/POST | /api/contacts/ | Emergency contacts |
| DELETE | /api/contacts/id/delete/ | Delete contact |
| GET/POST | /api/active-hours/ | Active hours settings |

---

## License
MIT License — Free to use and modify.