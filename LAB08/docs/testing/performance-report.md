# Reporte de Rendimiento y Verificación Técnica — HomeIT Care (`LAB08`)

**Última actualización:** 2026-11-28

---

## 1. Resultados verificados localmente

### 1.1. Compilación de firmware ESP32 (PlatformIO)

| Nodo | Entorno | RAM usada | Flash usada | Estado |
|---|---|---|---|---|
| `energy_node` | `esp32dev` | 49 292 B (15.0 %) | 1 053 671 B (80.4 %) | Compilado sin errores |
| `gateway_node` | `esp32dev` | 48 904 B (14.9 %) | 1 035 732 B (79.0 %) | Compilado sin errores |

### 1.2. Compilación y análisis estático Flutter

- `dart format .`: 0 errores.
- `flutter analyze`: `No issues found!`
- `flutter build apk --debug`: `app-debug.apk` compilado correctamente.

---

## 2. Mediciones E2E pendientes (Wokwi + Firebase + Android físico)

> **Estado:** Implementado, sin verificar en entorno real. Completar esta tabla durante la demostración final con 10 repeticiones por métrica (ver `docs/PENDING_USER_ACTIONS.md`).

| Métrica | Objetivo (RNF) | Promedio observado | Máximo observado | Resultado |
|---|---|---|---|---|
| Latencia de telemetría (Wokwi -> App) | <= 5.0 s (`RNF-001`) | *Pendiente* | *Pendiente* | Sin verificar |
| Tiempo de notificación de alerta | <= 5.0 s (`RNF-002`) | *Pendiente* | *Pendiente* | Sin verificar |
| Latencia de ejecución de comando (App -> Relé -> Confirmación) | <= 5.0 s | *Pendiente* | *Pendiente* | Sin verificar |
| Tiempo de consulta histórica (100 registros) | <= 3.0 s (`RNF-005`) | *Pendiente* | *Pendiente* | Sin verificar |
