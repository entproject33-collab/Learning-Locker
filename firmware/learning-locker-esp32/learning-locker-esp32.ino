/*
 * Learning Locker — ESP32 lock controller
 *
 * First boot:
 *   1. Connect to Wi-Fi "Learning-Locker-Setup" (password in secrets.h).
 *   2. Choose your 2.4 GHz Wi-Fi and enter its password.
 *   3. The board joins that network and advertises http://locker.local
 *
 * API (Bearer DEVICE_SECRET):
 *   POST /lock    -> lock immediately
 *   POST /unlock  -> unlock for unlockSeconds (default 8), then relock
 *   GET  /status  -> current lock/phone status
 *
 * Cloud relay (optional):
 *   When CLOUD_URL is set in secrets.h, the board polls
 *   POST <CLOUD_URL>/api/locker/device/poll over HTTPS and acknowledges
 *   commands at POST <CLOUD_URL>/api/locker/device/ack. This lets a hosted
 *   app control the box without inbound access to the campus network.
 *
 * Wiring defaults:
 *   Servo signal -> GPIO 26 (servo V+ from external 5V, common ground)
 *   Status LED -> GPIO 2 (onboard)
 *   Phone microswitch -> GPIO 25 to GND (COM=GND, NO=GPIO25), INPUT_PULLUP
 *   Manual release button (optional) -> GPIO 27 to GND, INPUT_PULLUP
 *
 * The servo holds the latch at 0° (locked) and moves to 90° (unlocked).
 * A standard servo is not fail-secure; add a mechanical stop or spring if the
 * drawer must stay locked without power. Keep a physical emergency release.
 * Do not rely on software alone.
 */

#include <WiFi.h>
#include <WiFiManager.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ESP32Servo.h>
#include "secrets.h"
#include "cloud_ca.h"

// ------------------------- hardware configuration -------------------------
const int SERVO_PIN = 26;
const int SERVO_LOCK_ANGLE = 0;
const int SERVO_UNLOCK_ANGLE = 90;
const unsigned long SERVO_MOVE_MS = 450;
const int STATUS_LED_PIN = 2;
const int PHONE_SENSOR_PIN = 25;     // microswitch to GND; LOW = phone present
const int MANUAL_RELEASE_PIN = -1;   // e.g. 27 for a button to GND; -1 = no button

const unsigned long DEFAULT_UNLOCK_SECONDS = 8;
const unsigned long MANUAL_RELEASE_HOLD_MS = 3000;
const unsigned long MANUAL_RELEASE_OPEN_MS = 5000;
const unsigned long CLOUD_POLL_MS = 3000;
const unsigned long CLOUD_RETRY_MS = 5000;
const unsigned long WIFI_RETRY_MS = 30000;

// ------------------------------- runtime ---------------------------------
WebServer server(80);
Servo lockServo;
unsigned long unlockUntil = 0;
unsigned long manualButtonDownAt = 0;
unsigned long lastCloudPollAt = 0;
unsigned long lastWifiRetryAt = 0;
unsigned long cloudPollInterval = CLOUD_POLL_MS;
bool manualReleaseHandled = false;

// ------------------------------- helpers ---------------------------------
void setLocked(bool locked) {
  lockServo.write(locked ? SERVO_LOCK_ANGLE : SERVO_UNLOCK_ANGLE);
  delay(SERVO_MOVE_MS);
  digitalWrite(STATUS_LED_PIN, locked ? LOW : HIGH);
}

bool isUnlocked() {
  return unlockUntil > 0 && millis() < unlockUntil;
}

const char* boolJson(bool value) {
  return value ? "true" : "false";
}

// -1 = unknown, 0 = no phone, 1 = phone present
int phoneState() {
  if (PHONE_SENSOR_PIN >= 0) {
    return digitalRead(PHONE_SENSOR_PIN) == LOW ? 1 : 0;
  }

  return -1;
}

String phoneJson() {
  const int state = phoneState();
  if (state < 0) return "null";
  return state > 0 ? "true" : "false";
}

String jsonStringField(const String &json, const char *field) {
  int index = json.indexOf(field);
  if (index < 0) return "";
  index = json.indexOf(':', index + strlen(field));
  if (index < 0) return "";
  index = json.indexOf('"', index + 1);
  if (index < 0) return "";
  const int end = json.indexOf('"', index + 1);
  if (end < 0) return "";
  return json.substring(index + 1, end);
}

long jsonNumberField(const String &json, const char *field) {
  int index = json.indexOf(field);
  if (index < 0) return -1;
  index = json.indexOf(':', index + strlen(field));
  if (index < 0) return -1;
  return json.substring(index + 1).toInt();
}

bool authorized() {
  return server.header("Authorization") == String("Bearer ") + DEVICE_SECRET;
}

void sendUnauthorized() {
  server.send(401, "application/json", "{\"error\":\"unauthorized\"}");
}

String statusJson() {
  const bool locked = !isUnlocked();
  String json = "{\"ok\":true,\"locked\":";
  json += boolJson(locked);
  json += ",\"phonePresent\":";
  json += phoneJson();
  json += ",\"lastUnlockAt\":null,\"message\":\"";
  json += locked ? "Locked" : "Unlocked";
  json += "\"}";
  return json;
}

void handleRoot() {
  const int state = phoneState();
  const String phone = state < 0
                         ? "No sensor"
                         : (state > 0 ? "Inside" : "Not detected");
  String page = R"HTML(<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Learning Locker device</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f5f0e6; color: #16150f; margin: 0; padding: 32px; }
    .card { max-width: 560px; margin: 0 auto; background: #fffdf8; border: 1px solid #e3dac8; border-radius: 24px; padding: 28px; }
    .badge { display: inline-block; background: #f6d64a; border-radius: 999px; padding: 6px 12px; font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    h1 { font-size: 28px; margin: 18px 0 8px; }
    p { color: #6f6859; line-height: 1.55; }
    code { background: #f5f0e6; padding: 2px 6px; border-radius: 6px; }
    dl { display: grid; grid-template-columns: 110px 1fr; gap: 10px; margin-top: 20px; }
    dt { color: #6f6859; }
    dd { margin: 0; font-weight: 700; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">Learning Locker</span>
    <h1>Lock controller</h1>
    <p>This is the local status page for the ESP32. Use the Learning Locker app to lock and unlock the box.</p>
    <dl>
      <dt>Wi-Fi</dt><dd>__SSID__</dd>
      <dt>IP</dt><dd>__IP__</dd>
      <dt>mDNS</dt><dd>locker.local</dd>
      <dt>Latch</dt><dd>__LOCKED__</dd>
      <dt>Phone</dt><dd>__PHONE__</dd>
    </dl>
  </main>
</body>
</html>)HTML";

  page.replace("__SSID__", WiFi.SSID());
  page.replace("__IP__", WiFi.localIP().toString());
  page.replace("__LOCKED__", isUnlocked() ? "Open" : "Locked");
  page.replace("__PHONE__", phone);
  server.send(200, "text/html", page);
}

void handleLock() {
  if (!authorized()) return sendUnauthorized();

  // If a phone sensor is wired, refuse to lock without a phone present.
  if (phoneState() == 0) {
    server.send(
      409,
      "application/json",
      "{\"ok\":false,\"locked\":true,\"phonePresent\":false,\"message\":\"No phone detected\"}"
    );
    return;
  }

  unlockUntil = 0;
  setLocked(true);
  Serial.println("API lock");
  server.send(200, "application/json", statusJson());
}

void handleUnlock() {
  if (!authorized()) return sendUnauthorized();

  unsigned long seconds = DEFAULT_UNLOCK_SECONDS;
  const String body = server.arg("plain");
  const int index = body.indexOf("\"unlockSeconds\":");
  if (index >= 0) {
    const unsigned long requested = body.substring(index + 16).toInt();
    if (requested >= 1 && requested <= 60) seconds = requested;
  }

  unlockUntil = millis() + seconds * 1000UL;
  setLocked(false);
  Serial.print("API unlock for ");
  Serial.print(seconds);
  Serial.println("s");

  String json = "{\"ok\":true,\"locked\":false,\"unlockSeconds\":";
  json += String(seconds);
  json += ",\"phonePresent\":";
  json += phoneJson();
  json += ",\"message\":\"Unlocked\"}";
  server.send(200, "application/json", json);
}

void handleStatus() {
  if (!authorized()) return sendUnauthorized();
  server.send(200, "application/json", statusJson());
}

// ----------------------------- cloud relay -------------------------------
void sendCloudAck(const String &commandId, bool ok, const String &message) {
  if (strlen(CLOUD_URL) == 0 || WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setCACert(GTS_ROOT_R1);

  HTTPClient http;
  const String url = String(CLOUD_URL) + "/api/locker/device/ack";
  if (!http.begin(client, url)) {
    Serial.println("Cloud ack: begin failed");
    return;
  }

  http.setTimeout(6000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + DEVICE_SECRET);

  String body = "{\"deviceId\":\"";
  body += DEVICE_ID;
  body += "\",\"commandId\":\"";
  body += commandId;
  body += "\",\"ok\":";
  body += boolJson(ok);
  body += ",\"locked\":";
  body += boolJson(!isUnlocked());
  body += ",\"phonePresent\":";
  body += phoneJson();
  body += ",\"message\":\"";
  body += message;
  body += "\"}";

  const int code = http.POST(body);
  if (code != 200) {
    Serial.print("Cloud ack HTTP ");
    Serial.println(code);
  }

  http.end();
}

void pollCloud() {
  if (strlen(CLOUD_URL) == 0 || WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setCACert(GTS_ROOT_R1);

  HTTPClient http;
  const String url = String(CLOUD_URL) + "/api/locker/device/poll";
  if (!http.begin(client, url)) {
    Serial.println("Cloud poll: begin failed");
    return;
  }

  http.setTimeout(6000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + DEVICE_SECRET);

  String body = "{\"deviceId\":\"";
  body += DEVICE_ID;
  body += "\",\"locked\":";
  body += boolJson(!isUnlocked());
  body += ",\"phonePresent\":";
  body += phoneJson();
  body += "}";

  const int code = http.POST(body);
  if (code != 200) {
    Serial.print("Cloud poll HTTP ");
    Serial.println(code);
    cloudPollInterval = CLOUD_RETRY_MS;
    http.end();
    return;
  }

  cloudPollInterval = CLOUD_POLL_MS;
  const String payload = http.getString();
  http.end();

  if (payload.indexOf("\"action\"") < 0) return;

  const String id = jsonStringField(payload, "\"id\"");
  const String action = jsonStringField(payload, "\"action\"");
  long seconds = jsonNumberField(payload, "\"unlockSeconds\"");

  bool ok = true;
  String message = "Locked";

  if (action == "unlock") {
    if (seconds < 1 || seconds > 60) seconds = DEFAULT_UNLOCK_SECONDS;
    unlockUntil = millis() + (unsigned long)seconds * 1000UL;
    setLocked(false);
    message = "Unlocked";
    Serial.print("Cloud unlock for ");
    Serial.print(seconds);
    Serial.println("s");
  } else if (action == "lock") {
    if (phoneState() == 0) {
      ok = false;
      message = "No phone detected";
      Serial.println("Cloud lock refused: no phone");
    } else {
      unlockUntil = 0;
      setLocked(true);
      Serial.println("Cloud lock");
    }
  } else {
    ok = false;
    message = "Unknown command";
  }

  if (id.length() > 0) sendCloudAck(id, ok, message);
}

void handleManualRelease() {
  if (MANUAL_RELEASE_PIN < 0) return;

  if (digitalRead(MANUAL_RELEASE_PIN) == LOW) {
    if (manualButtonDownAt == 0) manualButtonDownAt = millis();
    if (!manualReleaseHandled &&
        millis() - manualButtonDownAt >= MANUAL_RELEASE_HOLD_MS) {
      unlockUntil = millis() + MANUAL_RELEASE_OPEN_MS;
      setLocked(false);
      manualReleaseHandled = true;
      Serial.println("Manual release");
    }
  } else {
    manualButtonDownAt = 0;
    manualReleaseHandled = false;
  }
}

// --------------------------------- setup ---------------------------------
void setup() {
  Serial.begin(115200);
  delay(150);

  pinMode(STATUS_LED_PIN, OUTPUT);
  lockServo.attach(SERVO_PIN, 500, 2400);
  setLocked(true); // lock on boot

  if (PHONE_SENSOR_PIN >= 0) pinMode(PHONE_SENSOR_PIN, INPUT_PULLUP);
  if (MANUAL_RELEASE_PIN >= 0) pinMode(MANUAL_RELEASE_PIN, INPUT_PULLUP);

  Serial.println();
  Serial.println("Learning Locker ESP32 starting");

  WiFi.mode(WIFI_STA);
  WiFi.setHostname("learning-locker");

  // Preferred path: the registered campus network. The setup AP is a fallback.
  Serial.println("Trying campus Wi-Fi: Tufts_Wireless");
  WiFi.begin("Tufts_Wireless");
  const unsigned long campusStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - campusStart < 15000) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Campus Wi-Fi unavailable; starting setup AP");
    WiFi.disconnect(false);
    delay(100);

    WiFiManager wifiManager;
    wifiManager.setConfigPortalTimeout(0);
    wifiManager.setAPCallback([](WiFiManager *) {
      Serial.println("Setup AP: Learning-Locker-Setup");
      Serial.print("AP password: ");
      Serial.println(AP_PASSWORD);
      Serial.println("Open http://192.168.4.1 after connecting.");
    });

    if (!wifiManager.autoConnect("Learning-Locker-Setup", AP_PASSWORD)) {
      Serial.println("Wi-Fi setup failed; restarting in 3s");
      delay(3000);
      ESP.restart();
    }
  }

  Serial.print("Wi-Fi connected: ");
  Serial.println(WiFi.SSID());
  Serial.print("MAC: ");
  Serial.println(WiFi.macAddress());
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());

  if (MDNS.begin("locker")) {
    MDNS.addService("http", "tcp", 80);
    Serial.println("mDNS: http://locker.local");
  } else {
    Serial.println("mDNS failed; use the IP address");
  }

  server.on("/", HTTP_GET, handleRoot);
  server.on("/lock", HTTP_POST, handleLock);
  server.on("/unlock", HTTP_POST, handleUnlock);
  server.on("/status", HTTP_GET, handleStatus);
  server.begin();

  Serial.println("HTTP API ready on port 80");

  if (strlen(CLOUD_URL) > 0) {
    Serial.print("Cloud relay: ");
    Serial.println(CLOUD_URL);
    Serial.print("Device ID: ");
    Serial.println(DEVICE_ID);
  } else {
    Serial.println("Cloud relay disabled (CLOUD_URL is empty)");
  }

  lastCloudPollAt = millis() - CLOUD_POLL_MS;
  setLocked(true);
}

// --------------------------------- loop ----------------------------------
void loop() {
  server.handleClient();

  if (WiFi.status() != WL_CONNECTED &&
      millis() - lastWifiRetryAt >= WIFI_RETRY_MS) {
    lastWifiRetryAt = millis();
    Serial.println("Wi-Fi lost; reconnecting");
    WiFi.reconnect();
  }

  if (unlockUntil > 0 && millis() >= unlockUntil) {
    unlockUntil = 0;
    setLocked(true);
    Serial.println("Relocked");
  }

  handleManualRelease();

  if (millis() - lastCloudPollAt >= cloudPollInterval) {
    lastCloudPollAt = millis();
    pollCloud();
  }

  delay(2);
}
