# Escenarios de Prueba Reproducibles — HomeIT Care (`LAB08`)

Este documento define los escenarios controlados para comprobar el sistema completo (**Wokwi + Firebase RTDB + Flutter**) en condiciones iniciales equivalentes (`LAB08/firebase/seed.json`).

---

## Precondiciones comunes

1. Proyecto Firebase (plan Spark) configurado con `LAB08/firebase/database.rules.json` y datos iniciales de `LAB08/firebase/seed.json`.
2. Dos pestañas de Wokwi ejecutando `energy_node` y `gateway_node` con credenciales temporales de sesión (`node-energy` y `node-gateway`).
3. App Flutter instalada en dispositivo Android conectado o en ejecución con `flutter run`.

---

## Escenario E1 — Registro y detección de dispositivo desconocido (RF-001 a RF-008, RFF-006 a RFF-010)
- **Acción:** Presionar el botón **Unknown Device** (GPIO 25) en `gateway_node`.
- **Resultado esperado:**
  1. `gateway_node` publica el dispositivo con `recognitionStatus = "unknown"` e `isNew = true`.
  2. Se genera una alerta `unknown_device` de prioridad `warning`.
  3. En la app, el badge de **Alertas** incrementa y en **Dispositivos** aparece marcado como **Nuevo** y **Desconocido**.
- **Verificación de clasificación:** Abrir el detalle del dispositivo y pulsar **Marcar conocido**. El estado cambia a `known` y `isNew = false`.

## Escenario E2 — Degradación de red y recomendación (RF-009 a RF-014, RFF-011 a RFF-014)
- **Acción:** Presionar el botón **Degraded Network** (GPIO 26) en `gateway_node`.
- **Resultado esperado:**
  1. Latencia simulada sube por encima del umbral (`> 150 ms`) y/o pérdida supera `5 %`.
  2. El estado en **Red** cambia a `Regular` o `Deficiente`.
  3. Se muestra la recomendación de revisar o reiniciar el router y se genera alerta `network_slow` o `network_loss`.

## Escenario E3 — Lectura energética y cálculo V × I = P y kWh (RF-015 a RF-021, RN-004)
- **Acción:** Variar los potenciómetros de voltaje (GPIO 32) y corrientes (GPIO 33–36) en `energy_node`.
- **Resultado esperado:**
  1. `energy_node` calcula `powerW = voltageV * currentA` por equipo y acumula `energyKwh`.
  2. La pantalla **Energía** actualiza voltaje, corriente, potencia total y consumo por equipo en <= 5 s.

## Escenario E4 — Consumo anormal y alerta energética (RF-022, RF-023, RFF-018)
- **Acción:** Subir los potenciómetros de corriente hasta que la potencia total supere `powerWarningW` (`1500 W`).
- **Resultado esperado:**
  1. `energy_node` detecta la condición localmente y dispara alerta `high_consumption`.
  2. La app resalta el umbral superado y muestra la recomendación correspondiente.

## Escenario E5 — Control remoto de equipo y confirmación de relé (RF-024 a RF-029, RFF-020 a RFF-023, RN-005)
- **Acción:** En **Control de equipos**, apagar un equipo no crítico (ej. Televisor) y luego intentar apagar un equipo crítico (Router).
- **Resultado esperado:**
  1. Para el equipo crítico aparece el diálogo de confirmación antes de enviar.
  2. Se crea `pendingCommands/{equipmentId}` y `commands/{commandId}` con `status = "pending"`.
  3. `energy_node` ejecuta el comando, cambia el relé virtual (GPIO 16–19), actualiza `confirmedState` y marca el comando `executed`.
  4. Mientras el comando está pendiente, la app impide enviar comandos duplicados.

## Escenario E6 — Monitoreo ambiental con DHT22 (RF-030 a RF-035)
- **Acción:** Ajustar temperatura (`> 30 °C`) o humedad (`> 75 %`) en el sensor virtual DHT22 de `gateway_node`.
- **Resultado esperado:**
  1. `gateway_node` cambia `status` a `abnormal` y genera alerta `environment_abnormal`.
  2. La pantalla **Ambiente** muestra la recomendación de ventilación.

## Escenario E7 — Interrupción eléctrica simulada y recuperación (RF-036 a RF-039)
- **Acción:** Presionar el botón **Power Outage** (GPIO 25) en `energy_node`, esperar un ciclo y volver a presionar para restablecer.
- **Resultado esperado:**
  1. Durante el corte: `powerOutage = true`, voltaje y potencia en 0, relés protegidos, alerta crítica `power_outage` y aviso en pantalla.
  2. Al restablecer: evento y alerta informativa `power_restored`.

## Escenario E8 — Centro de alertas y reconocimiento (RF-040 a RF-046, RFF-024 a RFF-028)
- **Acción:** Filtrar alertas por **Nuevas**, pulsar **Marcar revisada** y luego **Marcar atendida**.
- **Resultado esperado:** El estado cambia en Firebase y el contador del badge en la barra inferior disminuye.

## Escenario E9 — Consulta histórica con filtros (RF-051, RF-052, RFF-029, RFF-030)
- **Acción:** En **Historial**, filtrar por periodo (**Últimas 24 h**) y por categoría (**Energía**, **Red**, etc.).
- **Resultado esperado:** Se listan los eventos correspondientes con hora local y fuente.

## Escenario E10 — Resiliencia ante desconexión (RF-057 a RF-059, RNF-018 a RNF-022, RN-006)
- **Acción:** Pausar uno de los nodos en Wokwi durante > 15 segundos.
- **Resultado esperado:**
  1. La app marca el nodo como **Sin señal** / **Desconectado** y las tarjetas muestran **Sin actualizar** con la hora de la última lectura conocida.
  2. Al reanudar el nodo, la reconexión con backoff restablece el estado **En línea**.
