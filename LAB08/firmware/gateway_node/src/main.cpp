#include <Arduino.h>
#include <ArduinoJson.h>
#include <DHT.h>

#include "firebase_rest_client.h"
#include "homeit_logic.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

constexpr int PIN_DHT = 15;
constexpr int PIN_BTN_UNKNOWN = 25;
constexpr int PIN_BTN_DEGRADED = 26;
constexpr int PIN_LED_STATUS = 2;

DHT dht(PIN_DHT, DHT22);
homeit::FirebaseRestClient fb(FIREBASE_HOST, FIREBASE_API_KEY, HOME_ID);

bool unknownScenarioActive = false;
bool degradedScenarioActive = false;
bool prevBtnUnknown = HIGH;
bool prevBtnDegraded = HIGH;
bool initialDevicesSeeded = false;

uint32_t lastSampleMs = 0;
uint32_t lastTelemetryMs = 0;
uint32_t lastHeartbeatMs = 0;
uint32_t lastHistoryMs = 0;

// Umbrales locales por defecto (RN-010)
float latencyWarningMs = 120.0f;
float packetLossCriticalPct = 5.0f;
float tempMinC = 15.0f;
float tempMaxC = 30.0f;
float humMinPct = 30.0f;
float humMaxPct = 75.0f;

void publishEvent(const char* category, const char* title, const String& description) {
  JsonDocument doc;
  doc["category"] = category;
  doc["title"] = title;
  doc["description"] = description;
  doc["source"] = "gateway";
  doc["timestamp"][".sv"] = "timestamp";
  int code = 0;
  String resp;
  fb.postJson("events", doc, code, resp);
}

void publishAlert(const char* alertId, const char* type, const char* priority,
                  const char* equipmentId, const char* title,
                  const String& description, const char* recommendation) {
  JsonDocument doc;
  doc["id"] = alertId;
  doc["type"] = type;
  doc["priority"] = priority;
  doc["source"] = "gateway";
  doc["equipmentId"] = equipmentId;
  doc["title"] = title;
  doc["description"] = description;
  doc["recommendation"] = recommendation;
  doc["status"] = "new";
  doc["createdAt"][".sv"] = "timestamp";
  doc["updatedAt"][".sv"] = "timestamp";
  int code = 0;
  String resp;
  fb.putJson(String("alerts/") + alertId, doc, code, resp);
}

void seedSimulatedDevicesIfNeeded() {
  if (initialDevicesSeeded || !fb.isAuthenticated()) return;
  struct SimDevice {
    const char* id;
    const char* internalId;
    const char* name;
    const char* ip;
    const char* mac;
    const char* category;
  };
  const SimDevice baseDevices[4] = {
      {"dev_router_01", "INT-001", "Router Domestico", "192.168.1.1", "AA:BB:CC:11:22:01", "router"},
      {"dev_pc_01", "INT-002", "Computadora Sala", "192.168.1.10", "AA:BB:CC:11:22:02", "computadora"},
      {"dev_tv_01", "INT-003", "Televisor Smart", "192.168.1.15", "AA:BB:CC:11:22:03", "televisor"},
      {"dev_phone_01", "INT-004", "Celular Familia", "192.168.1.22", "AA:BB:CC:11:22:04", "celular"},
  };

  for (int i = 0; i < 4; i++) {
    JsonDocument doc;
    doc["id"] = baseDevices[i].id;
    doc["internalId"] = baseDevices[i].internalId;
    doc["name"] = baseDevices[i].name;
    doc["ip"] = baseDevices[i].ip;
    doc["mac"] = baseDevices[i].mac;
    doc["category"] = baseDevices[i].category;
    doc["recognitionStatus"] = "known";
    doc["isOnline"] = true;
    doc["isNew"] = false;
    doc["firstSeenAt"][".sv"] = "timestamp";
    doc["lastSeenAt"][".sv"] = "timestamp";
    int code = 0;
    String resp;
    fb.putJson(String("devices/") + baseDevices[i].id, doc, code, resp);
  }
  initialDevicesSeeded = true;
}

void triggerUnknownDevice(bool active) {
  if (!fb.isAuthenticated()) return;
  if (active) {
    JsonDocument doc;
    doc["id"] = "dev_unknown_99";
    doc["internalId"] = "INT-099";
    doc["name"] = "Dispositivo Nuevo Detectado";
    doc["ip"] = "192.168.1.99";
    doc["mac"] = "AA:BB:CC:99:88:77";
    doc["category"] = "otros";
    doc["recognitionStatus"] = "unknown";
    doc["isOnline"] = true;
    doc["isNew"] = true;
    doc["firstSeenAt"][".sv"] = "timestamp";
    doc["lastSeenAt"][".sv"] = "timestamp";
    int code = 0;
    String resp;
    fb.putJson("devices/dev_unknown_99", doc, code, resp);

    publishAlert("ep_unknown_dev_AA_BB_CC_99_88_77", "unknown_device", "warning", "dev_unknown_99",
                 "Dispositivo desconocido en la red",
                 "Se detecto el equipo simulado AA:BB:CC:99:88:77 (192.168.1.99) sin autorizacion.",
                 "Revisa en Dispositivos si pertenece al hogar; si no lo reconoces, cambia la clave Wi-Fi.");
    publishEvent("device", "Dispositivo desconocido detectado",
                 "MAC simulada AA:BB:CC:99:88:77 agregada al inventario como desconocida.");
  } else {
    int code = 0;
    fb.deletePath("devices/dev_unknown_99", code);
    publishEvent("device", "Dispositivo desconocido desconectado",
                 "El equipo simulado AA:BB:CC:99:88:77 salio de la red.");
  }
}

void setup() {
  Serial.begin(115200);
  dht.begin();

  pinMode(PIN_BTN_UNKNOWN, INPUT_PULLUP);
  pinMode(PIN_BTN_DEGRADED, INPUT_PULLUP);
  pinMode(PIN_LED_STATUS, OUTPUT);
  digitalWrite(PIN_LED_STATUS, LOW);

  Serial.println("[GATEWAY] Nodo Gateway y Ambiental HomeIT Care iniciado.");
}

void loop() {
  uint32_t now = millis();

  bool btnUnk = digitalRead(PIN_BTN_UNKNOWN);
  if (prevBtnUnknown == HIGH && btnUnk == LOW) {
    unknownScenarioActive = !unknownScenarioActive;
    Serial.printf("[GATEWAY] Boton dispositivo desconocido -> %s\n", unknownScenarioActive ? "ON" : "OFF");
    triggerUnknownDevice(unknownScenarioActive);
  }
  prevBtnUnknown = btnUnk;

  bool btnDeg = digitalRead(PIN_BTN_DEGRADED);
  if (prevBtnDegraded == HIGH && btnDeg == LOW) {
    degradedScenarioActive = !degradedScenarioActive;
    Serial.printf("[GATEWAY] Boton red degradada -> %s\n", degradedScenarioActive ? "ON" : "OFF");
    publishEvent("network", degradedScenarioActive ? "Red degradada simulada" : "Red normalizada",
                 degradedScenarioActive ? "Latencia y perdida elevadas activadas." : "Metricas de red normales.");
  }
  prevBtnDegraded = btnDeg;

  static float temperatureC = 23.5f;
  static float humidityPct = 52.0f;
  static float latencyMs = 26.0f;
  static float packetLossPct = 0.2f;

  if (now - lastSampleMs >= 2000) {
    lastSampleMs = now;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) {
      temperatureC = t;
      humidityPct = h;
    }

    if (degradedScenarioActive) {
      latencyMs = 240.0f + static_cast<float>((now / 100) % 45);
      packetLossPct = 7.5f;
    } else {
      latencyMs = 22.0f + static_cast<float>((now / 200) % 15);
      packetLossPct = 0.2f;
    }
  }

  bool connected = fb.ensureWifiConnected(WIFI_SSID, WIFI_PASSWORD) &&
                   fb.ensureAuthenticated(NODE_EMAIL, NODE_PASSWORD);
  digitalWrite(PIN_LED_STATUS, connected ? HIGH : LOW);

  if (!connected) return;

  seedSimulatedDevicesIfNeeded();

  if (now - lastTelemetryMs >= 3000) {
    lastTelemetryMs = now;
    homeit::NetworkQuality quality =
        homeit::evaluateNetworkQuality(true, latencyMs, packetLossPct, latencyWarningMs, packetLossCriticalPct);
    bool envAbnormal =
        homeit::isEnvironmentAbnormal(temperatureC, humidityPct, tempMinC, tempMaxC, humMinPct, humMaxPct);

    JsonDocument netDoc;
    netDoc["latencyMs"] = latencyMs;
    netDoc["packetLossPct"] = packetLossPct;
    netDoc["quality"] = homeit::networkQualityToString(quality).c_str();
    netDoc["knownDevicesCount"] = 4;
    netDoc["unknownDevicesCount"] = unknownScenarioActive ? 1 : 0;
    netDoc["simulated"] = true;
    netDoc["timestamp"][".sv"] = "timestamp";
    int code = 0;
    String resp;
    fb.putJson("telemetry/current/network", netDoc, code, resp);

    JsonDocument envDoc;
    envDoc["temperatureC"] = temperatureC;
    envDoc["humidityPct"] = humidityPct;
    envDoc["status"] = envAbnormal ? "abnormal" : "normal";
    envDoc["simulated"] = true;
    envDoc["timestamp"][".sv"] = "timestamp";
    fb.putJson("telemetry/current/environment", envDoc, code, resp);

    if (packetLossPct >= packetLossCriticalPct) {
      publishAlert("ep_high_packet_loss", "network_loss", "critical", "router",
                   "Perdida elevada de paquetes",
                   String("Perdida simulada de ") + String(packetLossPct, 1) + "% en la red.",
                   "Acerca los equipos al router o reinicialo durante 30 segundos.");
    } else if (latencyMs >= latencyWarningMs) {
      publishAlert("ep_high_latency", "network_slow", "warning", "router",
                   "Conexion lenta detectada",
                   String("Latencia simulada de ") + String(latencyMs, 0) + " ms.",
                   "Reinicia el router y revisa si hay descargas pesadas activas.");
    }

    if (envAbnormal) {
      publishAlert("ep_env_abnormal", "environment_abnormal", "warning", "home",
                   "Condicion ambiental fuera de rango",
                   String("Temperatura: ") + String(temperatureC, 1) + " C, Humedad: " + String(humidityPct, 0) + "%.",
                   "Ventila la habitacion y protege los equipos de calor o humedad excesiva.");
    }
  }

  if (now - lastHistoryMs >= 45000) {
    lastHistoryMs = now;
    homeit::NetworkQuality quality =
        homeit::evaluateNetworkQuality(true, latencyMs, packetLossPct, latencyWarningMs, packetLossCriticalPct);
    bool envAbnormal =
        homeit::isEnvironmentAbnormal(temperatureC, humidityPct, tempMinC, tempMaxC, humMinPct, humMaxPct);

    JsonDocument netHist;
    netHist["latencyMs"] = latencyMs;
    netHist["packetLossPct"] = packetLossPct;
    netHist["quality"] = homeit::networkQualityToString(quality).c_str();
    netHist["timestamp"][".sv"] = "timestamp";
    int code = 0;
    String resp;
    fb.postJson("telemetry/history/network", netHist, code, resp);

    JsonDocument envHist;
    envHist["temperatureC"] = temperatureC;
    envHist["humidityPct"] = humidityPct;
    envHist["status"] = envAbnormal ? "abnormal" : "normal";
    envHist["timestamp"][".sv"] = "timestamp";
    fb.postJson("telemetry/history/environment", envHist, code, resp);
  }

  if (now - lastHeartbeatMs >= 5000) {
    lastHeartbeatMs = now;
    JsonDocument hb;
    hb["nodeId"] = "gateway";
    hb["online"] = true;
    hb["version"] = "1.0.0";
    hb["lastHeartbeatAt"][".sv"] = "timestamp";
    hb["lastError"] = "";
    int code = 0;
    String resp;
    fb.putJson("nodes/gateway", hb, code, resp);
  }
}
