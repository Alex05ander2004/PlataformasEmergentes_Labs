#pragma once

#include <cstdint>
#include <string>

namespace homeit {

constexpr float kNominalVoltageV = 220.0f;
constexpr float kMaxVoltageV = 250.0f;
constexpr float kOutageVoltageThresholdV = 5.0f;
constexpr float kPowerFactor = 1.0f; // Documentado: FP = 1.0 en simulación

constexpr float kMaxCurrentRouterA = 1.0f;
constexpr float kMaxCurrentComputerA = 5.0f;
constexpr float kMaxCurrentTvA = 3.0f;
constexpr float kMaxCurrentFridgeA = 6.0f;

enum class EquipmentId {
  Router = 0,
  Computer = 1,
  Tv = 2,
  Fridge = 3,
  Unknown = 99
};

enum class NetworkQuality {
  Good,
  Fair,
  Poor,
  Disconnected
};

enum class CommandAction {
  On,
  Off,
  Invalid
};

enum class CommandResultStatus {
  Executed,
  Rejected,
  Expired
};

struct CommandInput {
  std::string commandId;
  std::string equipmentKey;
  std::string action;
  int64_t createdAtMs;
  int64_t expiresAtMs;
};

struct CommandDecision {
  bool shouldExecute;
  CommandResultStatus status;
  EquipmentId equipment;
  CommandAction action;
  std::string reason;
};

// Escalado ADC (0..4095 en ESP32 12-bit) -> magnitud física simulada
float scaleAdcToVoltage(int adcRaw, int adcMax = 4095);
float scaleAdcToCurrent(int adcRaw, float maxCurrentA, int adcMax = 4095);

// Cálculo de potencia (W) asumiendo FP = 1.0; retorna 0 si el relé está apagado o hay apagón
float computePowerW(float voltageV, float currentA, bool relayOn, bool powerOutage);

// Incremento de energía (kWh) = P(W) * dt(ms) / 3_600_000_000.0
double computeEnergyDeltaKwh(float powerW, uint32_t deltaMs);

// Evaluación de calidad de red simulada
NetworkQuality evaluateNetworkQuality(bool nodeOnline, float latencyMs, float packetLossPct,
                                      float latencyWarningMs, float packetLossCriticalPct);
std::string networkQualityToString(NetworkQuality quality);

// Evaluación de condiciones ambientales anormales
bool isEnvironmentAbnormal(float temperatureC, float humidityPct,
                           float tempMinC, float tempMaxC,
                           float humMinPct, float humMaxPct);

// Validación e idempotencia de comandos
EquipmentId parseEquipmentId(const std::string& key);
CommandAction parseCommandAction(const std::string& action);
CommandDecision evaluateCommand(const CommandInput& cmd, int64_t nowMs,
                                const std::string& lastExecutedCommandId);

// Backoff exponencial para reconexión (ms)
uint32_t computeBackoffMs(uint8_t attempt, uint32_t baseMs = 1000, uint32_t maxMs = 30000);

} // namespace homeit
