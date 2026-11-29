#include "homeit_logic.h"

#include <algorithm>

namespace homeit {

float scaleAdcToVoltage(int adcRaw, int adcMax) {
  if (adcMax <= 0) return 0.0f;
  int clamped = std::max(0, std::min(adcRaw, adcMax));
  return (static_cast<float>(clamped) / static_cast<float>(adcMax)) * kMaxVoltageV;
}

float scaleAdcToCurrent(int adcRaw, float maxCurrentA, int adcMax) {
  if (adcMax <= 0 || maxCurrentA <= 0.0f) return 0.0f;
  int clamped = std::max(0, std::min(adcRaw, adcMax));
  return (static_cast<float>(clamped) / static_cast<float>(adcMax)) * maxCurrentA;
}

float computePowerW(float voltageV, float currentA, bool relayOn, bool powerOutage) {
  if (!relayOn || powerOutage || voltageV <= kOutageVoltageThresholdV || currentA <= 0.0f) {
    return 0.0f;
  }
  return voltageV * currentA * kPowerFactor;
}

double computeEnergyDeltaKwh(float powerW, uint32_t deltaMs) {
  if (powerW <= 0.0f || deltaMs == 0) return 0.0;
  return (static_cast<double>(powerW) * static_cast<double>(deltaMs)) / 3600000000.0;
}

NetworkQuality evaluateNetworkQuality(bool nodeOnline, float latencyMs, float packetLossPct,
                                      float latencyWarningMs, float packetLossCriticalPct) {
  if (!nodeOnline) return NetworkQuality::Disconnected;
  if (packetLossPct >= packetLossCriticalPct || latencyMs >= latencyWarningMs * 1.8f) {
    return NetworkQuality::Poor;
  }
  if (latencyMs >= latencyWarningMs || packetLossPct >= packetLossCriticalPct * 0.4f) {
    return NetworkQuality::Fair;
  }
  return NetworkQuality::Good;
}

std::string networkQualityToString(NetworkQuality quality) {
  switch (quality) {
    case NetworkQuality::Good:
      return "good";
    case NetworkQuality::Fair:
      return "fair";
    case NetworkQuality::Poor:
      return "poor";
    case NetworkQuality::Disconnected:
      return "disconnected";
  }
  return "disconnected";
}

bool isEnvironmentAbnormal(float temperatureC, float humidityPct,
                           float tempMinC, float tempMaxC,
                           float humMinPct, float humMaxPct) {
  return (temperatureC < tempMinC || temperatureC > tempMaxC ||
          humidityPct < humMinPct || humidityPct > humMaxPct);
}

EquipmentId parseEquipmentId(const std::string& key) {
  if (key == "router") return EquipmentId::Router;
  if (key == "computer") return EquipmentId::Computer;
  if (key == "tv") return EquipmentId::Tv;
  if (key == "fridge") return EquipmentId::Fridge;
  return EquipmentId::Unknown;
}

CommandAction parseCommandAction(const std::string& action) {
  if (action == "on") return CommandAction::On;
  if (action == "off") return CommandAction::Off;
  return CommandAction::Invalid;
}

CommandDecision evaluateCommand(const CommandInput& cmd, int64_t nowMs,
                                const std::string& lastExecutedCommandId) {
  CommandDecision decision{};
  decision.shouldExecute = false;
  decision.equipment = parseEquipmentId(cmd.equipmentKey);
  decision.action = parseCommandAction(cmd.action);

  if (cmd.commandId.empty()) {
    decision.status = CommandResultStatus::Rejected;
    decision.reason = "ID de comando vacio";
    return decision;
  }
  if (!lastExecutedCommandId.empty() && cmd.commandId == lastExecutedCommandId) {
    decision.status = CommandResultStatus::Rejected;
    decision.reason = "Comando duplicado (idempotencia)";
    return decision;
  }
  if (cmd.expiresAtMs > 0 && nowMs > cmd.expiresAtMs) {
    decision.status = CommandResultStatus::Expired;
    decision.reason = "Comando expirado antes de ejecutarse";
    return decision;
  }
  if (decision.equipment == EquipmentId::Unknown) {
    decision.status = CommandResultStatus::Rejected;
    decision.reason = "Equipo desconocido";
    return decision;
  }
  if (decision.action == CommandAction::Invalid) {
    decision.status = CommandResultStatus::Rejected;
    decision.reason = "Accion invalida";
    return decision;
  }

  decision.shouldExecute = true;
  decision.status = CommandResultStatus::Executed;
  decision.reason = "Comando valido";
  return decision;
}

uint32_t computeBackoffMs(uint8_t attempt, uint32_t baseMs, uint32_t maxMs) {
  uint8_t capped = attempt > 10 ? 10 : attempt;
  uint32_t delay = baseMs << capped;
  return delay > maxMs ? maxMs : delay;
}

} // namespace homeit
