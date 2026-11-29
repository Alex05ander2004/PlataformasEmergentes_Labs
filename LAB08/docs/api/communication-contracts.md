# Contrato de Datos y Comunicación — HomeIT Care

**Raíz en Firebase Realtime Database:** `homeit/homes/home_demo/`  
**Formato de timestamps:** milisegundos Unix UTC (`ServerValue.timestamp` / `".sv": "timestamp"` desde nodos). La app Flutter convierte siempre a hora local para mostrar al usuario.

---

## 1. Mapa de rutas, permisos y frecuencias

| Ruta bajo `homeit/homes/home_demo/` | Escribe | Lee | Frecuencia |
|---|---|---|---|
| `members/{uid}` | Consola Firebase (manual) | `admin`, `member`, `node_energy`, `node_gateway` | Estático / bajo demanda |
| `configuration` | `admin` | Todos los miembros | Al iniciar y al cambiar |
| `nodes/{nodeId}` (`energy` \| `gateway`) | Nodo propietario | `admin`, `member` | Heartbeat cada **5 s** (desconectado > **15 s**) |
| `devices/{deviceId}` | `gateway`, `admin` | `admin`, `member`, `gateway` | Al detectar cambio / clasificación |
| `equipment/{equipmentId}` | `energy` (estado confirmado), `admin` (metadatos) | `admin`, `member`, `energy` | Al cambiar estado / cada **3 s** |
| `telemetry/current/network` | `gateway` | `admin`, `member` | Cada **3 s** |
| `telemetry/current/environment` | `gateway` | `admin`, `member` | Cada **3 s** |
| `telemetry/current/energy` | `energy` | `admin`, `member` | Cada **3 s** |
| `telemetry/history/{type}/{pushId}` | `gateway` (`network`, `environment`) / `energy` (`energy`) | `admin`, `member` | Cada **45 s** (retención máx. 500 registros por rama) |
| `alerts/{alertId}` | `gateway`, `energy`, `admin` (solo `status`) | `admin`, `member` | Por evento (ID determinista por episodio) |
| `commands/{commandId}` | `admin` (crea `pending`), `energy` (actualiza resultado) | `admin`, `member`, `energy` | Bajo demanda / polling nodo **2 s** |
| `pendingCommands/{equipmentId}` | `admin` (reserva transaccional), `energy` (libera `null`) | `admin`, `member`, `energy` | Ciclo de comando |
| `events/{pushId}` | `gateway`, `energy`, `admin` | `admin`, `member` | Por evento |
| `scenarios/active` | `admin`, `gateway`, `energy` | Todos | Por cambio de escenario |

---

## 2. Esquemas y ejemplos JSON

### 2.1. `members/{uid}`
```json
{
  "role": "admin",
  "displayName": "Administrador Hogar Demo",
  "createdAt": 1764300000000
}
```
- `role`: `"admin" | "member" | "node_energy" | "node_gateway"`

### 2.2. `devices/{deviceId}`
```json
{
  "id": "dev_router_01",
  "internalId": "INT-001",
  "name": "Router Principal",
  "ip": "192.168.1.1",
  "mac": "AA:BB:CC:11:22:01",
  "category": "router",
  "recognitionStatus": "known",
  "isOnline": true,
  "isNew": false,
  "firstSeenAt": 1764300000000,
  "lastSeenAt": 1764380000000
}
```
- `category`: `"celular" | "computadora" | "laptop" | "televisor" | "consola" | "router" | "otros"`
- `recognitionStatus`: `"known" | "unknown"`

### 2.3. `equipment/{equipmentId}`
Equipos fijos del nodo energético: `router`, `computer`, `tv`, `fridge`.
```json
{
  "id": "router",
  "name": "Router Wi-Fi",
  "category": "router",
  "confirmedState": "on",
  "requestedState": "on",
  "critical": true,
  "voltageV": 220.4,
  "currentA": 0.12,
  "powerW": 26.45,
  "energyKwh": 0.184,
  "lastCommandId": "cmd_1764380000_router",
  "updatedAt": 1764380000000
}
```
- `confirmedState` / `requestedState`: `"on" | "off" | "unknown"`
- `critical`: `true` para `router` y `fridge` (exige diálogo de confirmación en UI antes de apagar).

### 2.4. `telemetry/current/network`
```json
{
  "latencyMs": 28.5,
  "packetLossPct": 0.4,
  "quality": "good",
  "knownDevicesCount": 4,
  "unknownDevicesCount": 0,
  "simulated": true,
  "timestamp": 1764380000000
}
```
- `quality`: `"good" | "fair" | "poor" | "disconnected"`

### 2.5. `telemetry/current/environment`
```json
{
  "temperatureC": 23.4,
  "humidityPct": 52.0,
  "status": "normal",
  "simulated": true,
  "timestamp": 1764380000000
}
```
- `status`: `"normal" | "abnormal"`

### 2.6. `telemetry/current/energy`
```json
{
  "voltageV": 220.2,
  "totalCurrentA": 1.85,
  "totalPowerW": 407.37,
  "totalEnergyKwh": 2.451,
  "powerOutage": false,
  "simulated": true,
  "timestamp": 1764380000000,
  "perEquipment": {
    "router": { "currentA": 0.12, "powerW": 26.42, "energyKwh": 0.184, "relayOn": true },
    "computer": { "currentA": 0.65, "powerW": 143.13, "energyKwh": 0.812, "relayOn": true },
    "tv": { "currentA": 0.38, "powerW": 83.68, "energyKwh": 0.425, "relayOn": true },
    "fridge": { "currentA": 0.70, "powerW": 154.14, "energyKwh": 1.030, "relayOn": true }
  }
}
```

### 2.7. `commands/{commandId}` y `pendingCommands/{equipmentId}`
Ciclo de vida: `pending -> executed | rejected | expired`.
```json
{
  "id": "cmd_1764380012345_tv",
  "equipmentId": "tv",
  "action": "off",
  "requestedBy": "uid_anon_demo",
  "createdAt": 1764380012345,
  "expiresAt": 1764380042345,
  "status": "pending",
  "executedAt": null,
  "reason": null
}
```
- `pendingCommands/{equipmentId}` almacena `{ "commandId": "...", "action": "off", "createdAt": ..., "expiresAt": ... }` mediante transacción para impedir comandos duplicados simultáneos. Al terminar (`executed`/`rejected`/`expired`), el nodo libera `pendingCommands/{equipmentId} = null`.

### 2.8. `alerts/{alertId}`
ID determinista por episodio (ej. `ep_unknown_dev_AA_BB_CC_99_88_77`, `ep_power_outage_active`, `ep_high_latency`, `ep_high_packet_loss`, `ep_env_temp`, `ep_high_power_tv`).
```json
{
  "id": "ep_high_latency",
  "type": "network_slow",
  "priority": "warning",
  "source": "gateway",
  "equipmentId": "router",
  "title": "Conexión a Internet lenta",
  "description": "La latencia simulada alcanzó 185 ms (umbral: 120 ms).",
  "recommendation": "Reinicia el router durante 30 segundos y verifica si hay descargas activas.",
  "status": "new",
  "createdAt": 1764380000000,
  "updatedAt": 1764380000000
}
```
- `priority`: `"info" | "warning" | "critical"`
- `status`: `"new" | "reviewed" | "resolved"`

### 2.9. `events/{pushId}`
```json
{
  "id": "-Nxyz123",
  "category": "power",
  "title": "Suministro eléctrico restablecido",
  "description": "Voltaje recuperado a 220.1 V; relés restaurados a su estado previo.",
  "source": "energy",
  "timestamp": 1764380050000
}
```
- `category`: `"device" | "network" | "energy" | "control" | "environment" | "power" | "system"`

### 2.10. `nodes/{nodeId}`
```json
{
  "nodeId": "energy",
  "online": true,
  "version": "1.0.0",
  "lastHeartbeatAt": 1764380055000,
  "lastError": ""
}
```

### 2.11. `configuration`
```json
{
  "homeName": "Hogar Demo HomeIT",
  "telemetryIntervalMs": 3000,
  "commandPollIntervalMs": 2000,
  "historyIntervalMs": 45000,
  "nodeOfflineTimeoutMs": 15000,
  "latencyWarningMs": 120.0,
  "packetLossCriticalPct": 5.0,
  "powerWarningW": 1800.0,
  "dailyKwhWarning": 12.0,
  "tempMinC": 15.0,
  "tempMaxC": 30.0,
  "humidityMinPct": 30.0,
  "humidityMaxPct": 75.0
}
```
