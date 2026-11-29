# AGENTS.md — HomeIT Care (`LAB08/`)

Reglas permanentes para el desarrollo de **HomeIT Care** dentro de `LAB08/`.

## 1. Prioridad y fuente de verdad
1. Restricciones obligatorias (sección 2).
2. Reglas de Git (sección 3).
3. `LAB08/docs/requirements/requirements.md` (RF-001–059, RFF-001–033, RNF-001–036, RN-001–010, secciones 7 y 8).
4. Prompt maestro del proyecto.
5. Criterio técnico del agente.

Idioma: código e identificadores en **inglés**; interfaz, mensajes al usuario y documentación en **español**.

## 2. Restricciones obligatorias
- **Cero hardware físico:** todo componente electrónico vive en Wokwi.
- **App móvil:** Flutter ejecutado en Android (`applicationId = com.homeit.care`).
- **Único intermediario:** Firebase Realtime Database (plan Spark gratuito; prohibido Cloud Functions / Blaze).
- **Conectividad IoT:** los nodos ESP32 solo inician conexiones salientes HTTPS hacia Firebase. Sin servidor local, sin MQTT en PC, sin conexión directa Flutter -> ESP32.
- **Wokwi Community es público:** nunca guardar contraseñas ni tokens en los proyectos públicos de Wokwi ni en el repositorio.
- **Transparencia de simulación:** todos los datos de red, energía y ambiente son simulados; indicarlo claramente en UI y docs. Nunca afirmar medición física, escaneo real de LAN ni protección real.
- **Fuera de alcance:** todo lo listado en la sección 8 de `requirements.md`.

## 3. Reglas de Git
- Repositorio compartido único en la raíz; todo el proyecto vive en `LAB08/`. Prohibido modificar otros laboratorios o archivos de la raíz (`README.md`, `.gitignore`, etc.).
- Rama de trabajo actual: `Lab08/Project_Final`. Prohibido `git init`, `git remote add/set-url`, `push --force`, `git reset --hard`, `git clean -fd`, o commits directos en `main`.
- Prohibido `git add .` o `git add -A` desde la raíz: usar siempre `git add LAB08/`.
- Antes de cada commit revisar `git status` y `git diff --cached --name-only` (todas las rutas deben empezar por `LAB08/`).
- Conventional Commits con alcance: `chore(lab08): ...`, `feat(lab08): ...`, `fix(lab08): ...`, `docs(lab08): ...`.
- Pedir confirmación explícita antes de `git push`, merges, borrar archivos, instalar software, cambiar configuración global o `firebase deploy`.
- Excluir de Git: `build/`, `.dart_tool/`, `android/local.properties`, keystores, `.env`, `secrets.h`, cuentas de servicio, tokens y `.pio/`.

## 4. Arquitectura
- **App Flutter (`LAB08/lib/`):** arquitectura *feature-first* con capas `presentation`, `domain` y `data`.
  - Estado: Riverpod | Navegación: GoRouter | Gráficos: una sola librería mantenida.
  - Los widgets no consultan Firebase ni contienen lógica de negocio (`widget -> provider -> repository`).
  - Modelos tipados (`HomeDevice`, `Equipment`, `NetworkMetrics`, `EnergyMeasurement`, `EnvironmentMeasurement`, `Alert`, `DeviceCommand`, `SystemEvent`, `HomeConfiguration`, `NodeStatus`).
  - Repositorios detrás de interfaces; implementaciones falsas solo en `test/`.
  - Datos inválidos/ausentes muestran error visible; datos antiguos se marcan como "sin actualizar" con hora de última lectura.
- **Nodos virtuales (`LAB08/firmware/`):**
  - `energy_node`: voltaje (0–250 V, nominal 220 V), 4 corrientes (router, computadora, televisor, refrigeradora), 4 relés con LED, botón de apagón, buzzer.
  - `gateway_node`: DHT22 + Gateway lógico de red (dispositivos, latencia, pérdida, escenarios), botones de dispositivo desconocido y red degradada, LED de estado.
  - Solo pines **ADC1 (GPIO 32, 33, 34, 35, 36, 39)** para entradas analógicas.
  - Bucle no bloqueante con `millis()`, TLS con certificado raíz, reconexión con backoff, lógica pura desacoplada para pruebas nativas.

## 5. Contrato de datos (`homeit/homes/home_demo/`)
Definido en `LAB08/docs/api/communication-contracts.md` antes de implementar módulos:
- `members/{uid}` (`admin | member | node_energy | node_gateway`)
- `devices/{deviceId}`, `equipment/{equipmentId}`
- `telemetry/current/{network|energy|environment}`
- `telemetry/history/{network|energy|environment}/{pushId}`
- `alerts/{alertId}`, `commands/{commandId}`, `pendingCommands/{equipmentId}`
- `events/{pushId}`, `nodes/{nodeId}`, `scenarios/`, `configuration/`
- Comandos: `pending -> executed | rejected | expired` con reserva transaccional en `pendingCommands/{equipmentId}` e idempotencia por `commandId`.
- Timestamps del servidor Firebase en UTC; la app muestra hora local.

## 6. Definición de terminado y verificaciones
Una funcionalidad está terminada solo si está conectada a Firebase, maneja estados carga/vacío/error, está validada, probada, documentada, trazada en `docs/requirements/traceability.md` y demostrada de extremo a extremo.

Comandos obligatorios desde `LAB08/` antes de cada commit:
```powershell
dart format .
flutter analyze
flutter test
git diff --check -- .
git status
```
Si se modifica firmware: `pio run` (y `pio test`) en cada nodo.
Actualizar `LAB08/docs/PROGRESS.md` al final de cada sesión.
