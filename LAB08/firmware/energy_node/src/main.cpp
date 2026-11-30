#include <Arduino.h>
#include <ArduinoJson.h>

#include "firebase_rest_client.h"
#include "homeit_logic.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

// Pines ADC1 exclusivamente (GPIO 32..36)
constexpr int PIN_POT_VOLTAGE = 32;
constexpr int PIN_POT_ROUTER = 33;
constexpr int PIN_POT_COMPUTER = 34;
constexpr int PIN_POT_TV = 35;
constexpr int PIN_POT_FRIDGE = 36;

// Salidas digitales: 4 relés + LEDs, botón de apagón y buzzer
constexpr int RELAY_PINS[4] = {16, 17, 18, 19};
constexpr int PIN_BTN_OUTAGE = 25;
constexpr int PIN_BUZZER = 26;

const char* EQ_KEYS[4] = {"router", "computer", "tv", "fridge"};
const float EQ_MAX_AMPS[4] = {
    homeit::kMaxCurrentRouterA,
    homeit::kMaxCurrentComputerA,
    homeit::kMaxCurrentTvA,
    homeit::kMaxCurrentFridgeA,
};
const int EQ_POT_PINS[4] = {PIN_POT_ROUTER, PIN_POT_COMPUTER, PIN_POT_TV, PIN_POT_FRIDGE};

homeit::FirebaseRestClient fb(FIREBASE_HOST, FIREBASE_API_KEY, HOME_ID);

bool relayStates[4] = {true, true, true, true};
bool savedRelayBeforeOutage[4] = {true, true, true, true};
double energyKwh[4] = {0.0, 0.0, 0.0, 0.0};
float powerWarningW = 1800.0f;

bool manualOutageActive = false;
bool prevOutageState = false;
bool prevBtnState = HIGH;
bool kwhLoadedFromDb = false;

String lastExecutedCmdId = "";

uint32_t lastSampleMs = 0;
uint32_t lastTelemetryMs = 0;
uint32_t lastCmdPollMs = 0;
uint32_t lastHeartbeatMs = 0;
uint32_t lastHistoryMs = 0;

void applyRelaysToHardware(bool outage) {
  for (int i = 0; i < 4; i++) {
    bool active = (!outage) && relayStates[i];
    digitalWrite(RELAY_PINS[i], active ? HIGH : LOW);
  }
}

void publishEvent(const char* category, const char* title, const String& description) {
  JsonDocument doc;
  doc["category"] = category;
  doc["title"] = title;
  doc["description"] = description;
  doc["source"] = "energy";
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
  doc["source"] = "energy";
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

void recoverInitialEnergyFromFirebase() {
  if (kwhLoadedFromDb || !fb.isAuthenticated()) return;
  JsonDocument doc;
  int code = 0;
  if (fb.getJson("telemetry/current/energy/perEquipment", doc, code)) {
    for (int i = 0; i < 4; i++) {
      if (!doc[EQ_KEYS[i]]["energyKwh"].isNull()) {
        energyKwh[i] = doc[EQ_KEYS[i]]["energyKwh"].as<double>();
      }
    }
    kwhLoadedFromDb = true;
    Serial.println("[ENERGY] kWh acumulado recuperado desde Firebase.");
  }
}

void pollPendingCommands() {
  if (!fb.isAuthenticated()) return;
  for (int i = 0; i < 4; i++) {
    String path = String("pendingCommands/") + EQ_KEYS[i];
    JsonDocument pendingDoc;
    int code = 0;
    if (!fb.getJson(path, pendingDoc, code) || pendingDoc.isNull()) {
      continue;
    }

    homeit::CommandInput input;
    input.commandId = pendingDoc["commandId"] | "";
    input.equipmentKey = EQ_KEYS[i];
    input.action = pendingDoc["action"] | "";
    input.createdAtMs = pendingDoc["createdAt"] | static_cast<int64_t>(0);
    input.expiresAtMs = pendingDoc["expiresAt"] | static_cast<int64_t>(0);

    // Usamos millis() solo si no hay reloj absoluto; si expiresAt > 1e12,
    // comparamos validez relativa contra createdAt para no rechazar falsamente.
    int64_t nowCheck = (input.expiresAtMs > 1000000000000LL) ? input.createdAtMs : static_cast<int64_t>(millis());
    homeit::CommandDecision decision = homeit::evaluateCommand(input, nowCheck, lastExecutedCmdId.c_str());

    if (decision.shouldExecute) {
      bool turnOn = (decision.action == homeit::CommandAction::On);
      relayStates[i] = turnOn;
      savedRelayBeforeOutage[i] = turnOn;
      applyRelaysToHardware(prevOutageState);
      lastExecutedCmdId = String(input.commandId.c_str());

      JsonDocument eqPatch;
      eqPatch["confirmedState"] = turnOn ? "on" : "off";
      eqPatch["lastCommandId"] = input.commandId.c_str();
      eqPatch["updatedAt"][".sv"] = "timestamp";
      String resp;
      fb.patchJson(String("equipment/") + EQ_KEYS[i], eqPatch, code, resp);

      publishEvent("control", turnOn ? "Equipo encendido" : "Equipo apagado",
                   String("Comando ejecutado sobre ") + EQ_KEYS[i]);
    }

    // Actualizar estado del comando en /commands/{commandId}
    if (!input.commandId.empty()) {
      JsonDocument cmdPatch;
      if (decision.status == homeit::CommandResultStatus::Executed) {
        cmdPatch["status"] = "executed";
      } else if (decision.status == homeit::CommandResultStatus::Expired) {
        cmdPatch["status"] = "expired";
      } else {
        cmdPatch["status"] = "rejected";
      }
      cmdPatch["reason"] = decision.reason.c_str();
      cmdPatch["executedAt"][".sv"] = "timestamp";
      String resp;
      fb.patchJson(String("commands/") + input.commandId.c_str(), cmdPatch, code, resp);
    }

    // Liberar reserva pendingCommands/{equipmentId}
    fb.deletePath(path, code);
  }
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);

  for (int i = 0; i < 4; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
  }
  pinMode(PIN_BTN_OUTAGE, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_BUZZER, LOW);

  applyRelaysToHardware(false);
  lastSampleMs = millis();
  Serial.println("[ENERGY] Nodo energetico HomeIT Care iniciado.");
}

void loop() {
  uint32_t now = millis();

  // Botón de apagón simulado (toggle con antirrebote simple)
  bool btn = digitalRead(PIN_BTN_OUTAGE);
  if (prevBtnState == HIGH && btn == LOW) {
    manualOutageActive = !manualOutageActive;
    Serial.printf("[ENERGY] Boton apagon -> %s\n", manualOutageActive ? "ACTIVO" : "RESTAURADO");
  }
  prevBtnState = btn;

  // Lecturas analógicas cada 500 ms (no bloqueante)
  static float voltageV = homeit::kNominalVoltageV;
  static float currentsA[4] = {0};
  static float powersW[4] = {0};
  static float totalCurrentA = 0;
  static float totalPowerW = 0;
  static bool currentOutage = false;

  if (now - lastSampleMs >= 500) {
    uint32_t dt = now - lastSampleMs;
    lastSampleMs = now;

    int rawV = analogRead(PIN_POT_VOLTAGE);
    voltageV = manualOutageActive ? 0.0f : homeit::scaleAdcToVoltage(rawV);
    currentOutage = manualOutageActive || (voltageV <= homeit::kOutageVoltageThresholdV);

    // Reglas locales autónomas (RN-010): funcionan sin Firebase
    if (currentOutage && !prevOutageState) {
      for (int i = 0; i < 4; i++) {
        savedRelayBeforeOutage[i] = relayStates[i];
      }
      applyRelaysToHardware(true);
      tone(PIN_BUZZER, 1200, 350);
      publishAlert("ep_power_outage_active", "power_outage", "critical", "home",
                   "Interrupcion electrica simulada",
                   "El voltaje simulado cayo a 0 V en el nodo energetico.",
                   "Verifica el interruptor principal y protege tus equipos sensibles.");
      publishEvent("power", "Interrupcion electrica detectada",
                   "Voltaje simulado = 0 V; relés protegidos.");
    } else if (!currentOutage && prevOutageState) {
      for (int i = 0; i < 4; i++) {
        relayStates[i] = savedRelayBeforeOutage[i];
      }
      applyRelaysToHardware(false);
      noTone(PIN_BUZZER);
      publishAlert("ep_power_restored", "power_restored", "info", "home",
                   "Suministro electrico restablecido",
                   String("Voltaje recuperado a ") + String(voltageV, 1) + " V.",
                   "Revisa que el router y los equipos esenciales operen con normalidad.");
      publishEvent("power", "Suministro electrico restablecido",
                   "Relés restaurados a su estado previo.");
    }
    prevOutageState = currentOutage;

    totalCurrentA = 0.0f;
    totalPowerW = 0.0f;
    for (int i = 0; i < 4; i++) {
      int rawI = analogRead(EQ_POT_PINS[i]);
      currentsA[i] = (relayStates[i] && !currentOutage) ? homeit::scaleAdcToCurrent(rawI, EQ_MAX_AMPS[i]) : 0.0f;
      powersW[i] = homeit::computePowerW(voltageV, currentsA[i], relayStates[i], currentOutage);
      energyKwh[i] += homeit::computeEnergyDeltaKwh(powersW[i], dt);
      totalCurrentA += currentsA[i];
      totalPowerW += powersW[i];
    }

    if (!currentOutage && totalPowerW > powerWarningW) {
      tone(PIN_BUZZER, 1800, 150);
    }
  }

  // Conectividad Firebase (saliente HTTPS)
  if (fb.ensureWifiConnected(WIFI_SSID, WIFI_PASSWORD)) {
    if (fb.ensureAuthenticated(NODE_EMAIL, NODE_PASSWORD)) {
      recoverInitialEnergyFromFirebase();

      if (now - lastTelemetryMs >= 3000) {
        lastTelemetryMs = now;
        double totalKwh = energyKwh[0] + energyKwh[1] + energyKwh[2] + energyKwh[3];

        JsonDocument doc;
        doc["voltageV"] = voltageV;
        doc["totalCurrentA"] = totalCurrentA;
        doc["totalPowerW"] = totalPowerW;
        doc["totalEnergyKwh"] = totalKwh;
        doc["powerOutage"] = currentOutage;
        doc["simulated"] = true;
        doc["timestamp"][".sv"] = "timestamp";
        for (int i = 0; i < 4; i++) {
          doc["perEquipment"][EQ_KEYS[i]]["currentA"] = currentsA[i];
          doc["perEquipment"][EQ_KEYS[i]]["powerW"] = powersW[i];
          doc["perEquipment"][EQ_KEYS[i]]["energyKwh"] = energyKwh[i];
          doc["perEquipment"][EQ_KEYS[i]]["relayOn"] = (!currentOutage && relayStates[i]);
        }

        int code = 0;
        String resp;
        Serial.println("[TEL] enviando");
        fb.putJson("telemetry/current/energy", doc, code, resp);
        Serial.printf("[TEL] %d %s\n", code, resp.substring(0, 200).c_str());

        if (!currentOutage && totalPowerW > powerWarningW) {
          publishAlert("ep_high_power_total", "high_consumption", "warning", "home",
                       "Consumo electrico elevado",
                       String("La potencia total alcanzo ") + String(totalPowerW, 1) + " W.",
                       "Apaga los equipos que no estes utilizando para reducir consumo.");
        }
      }

      if (now - lastHistoryMs >= 45000) {
        lastHistoryMs = now;
        double totalKwh = energyKwh[0] + energyKwh[1] + energyKwh[2] + energyKwh[3];
        JsonDocument hist;
        hist["voltageV"] = voltageV;
        hist["totalCurrentA"] = totalCurrentA;
        hist["totalPowerW"] = totalPowerW;
        hist["totalEnergyKwh"] = totalKwh;
        hist["timestamp"][".sv"] = "timestamp";
        int code = 0;
        String resp;
        fb.postJson("telemetry/history/energy", hist, code, resp);
      }

      if (now - lastHeartbeatMs >= 5000) {
        lastHeartbeatMs = now;
        JsonDocument hb;
        hb["nodeId"] = "energy";
        hb["online"] = true;
        hb["version"] = "1.0.0";
        hb["lastHeartbeatAt"][".sv"] = "timestamp";
        hb["lastError"] = "";
        int code = 0;
        String resp;
        fb.putJson("nodes/energy", hb, code, resp);
      }

      // Comandos al final para que no retrasen el primer envio de datos
      if (millis() - lastCmdPollMs >= 5000) {
        Serial.println("[CMD] inicio");
        pollPendingCommands();
        lastCmdPollMs = millis();
        Serial.println("[CMD] fin");
      }
    }
  }
}