#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

#define BUTTON_PIN 2

#define SERVICE_UUID        "12345678-1234-1234-1234-123456789abc"
#define CHARACTERISTIC_UUID "abcd1234-ab12-ab12-ab12-abcdef123456"

BLECharacteristic *pCharacteristic;
bool deviceConnected = false;
bool braceletON = false;
bool isActiveHour = false;

int tapCount = 0;
unsigned long lastTapTime = 0;
const unsigned long tapWindow = 2000;

class MyServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) {
    deviceConnected = true;
    Serial.println("Phone connected!");
  }
  void onDisconnect(BLEServer* pServer) {
    deviceConnected = false;
    Serial.println("Phone disconnected!");
    pServer->startAdvertising();
  }
};

class MyCharCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *pCharacteristic) {
    String value = pCharacteristic->getValue().c_str();
    Serial.print("Received from app: ");
    Serial.println(value);
    if (value == "ACTIVE") {
      isActiveHour = true;
      Serial.println("Active hour ON - 2 taps = SOS");
    }
    if (value == "INACTIVE") {
      isActiveHour = false;
      Serial.println("Inactive hour - 3 taps = SOS");
    }
  }
};

void sendToPhone(String message) {
  if (deviceConnected) {
    pCharacteristic->setValue(message.c_str());
    pCharacteristic->notify();
    Serial.println("Sent to phone: " + message);
  }
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  BLEDevice::init("SOS_Bracelet");
  BLEServer *pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());
  BLEService *pService = pServer->createService(SERVICE_UUID);
  pCharacteristic = pService->createCharacteristic(
    CHARACTERISTIC_UUID,
    BLECharacteristic::PROPERTY_READ |
    BLECharacteristic::PROPERTY_NOTIFY |
    BLECharacteristic::PROPERTY_WRITE
  );
  pCharacteristic->addDescriptor(new BLE2902());
  pCharacteristic->setCallbacks(new MyCharCallbacks());
  pService->start();

  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06);
  pAdvertising->start();

  Serial.println("SOS Bracelet Ready!");
  Serial.println("Bluetooth ON - Searching for phone...");
  Serial.println("1 tap = ON/OFF");
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    delay(200);
    tapCount++;
    lastTapTime = millis();
    Serial.println("Tap!");
    while(digitalRead(BUTTON_PIN) == LOW);
  }

  if (tapCount > 0 && millis() - lastTapTime > tapWindow) {
    Serial.print("Total taps: ");
    Serial.println(tapCount);

    if (tapCount == 1) {
      braceletON = !braceletON;
      if (braceletON) {
        Serial.println("Bracelet ON!");
        sendToPhone("BRACELET_ON");
      } else {
        Serial.println("Bracelet OFF!");
        sendToPhone("BRACELET_OFF");
      }
    }

    if (braceletON) {
      if (isActiveHour && tapCount == 2) {
        Serial.println("SOS! Active hour 2 tap!");
        sendToPhone("SOS_ACTIVE");
      }
      if (!isActiveHour && tapCount == 3) {
        Serial.println("SOS! Inactive hour 3 tap!");
        sendToPhone("SOS_INACTIVE");
      }
    }

    tapCount = 0;
  }
}