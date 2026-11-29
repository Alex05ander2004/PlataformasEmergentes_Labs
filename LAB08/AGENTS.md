# AGENTS.md — HomeIT Care (`LAB08/`)

Reglas permanentes para el desarrollo de **HomeIT Care** dentro de `LAB08/`.

## 1. Prioridad y fuente de verdad
1. Restricciones obligatorias (sección 2).
2. Reglas de Git (sección 3).
3. `LAB08/docs/requirements/requirements.md` (RF-001–059, RFF-001–033, RNF-001–036, RN-001–010, secciones 7 y 8).
4. Prompt maestro + reglas de ejecución autónoma.
5. Criterio técnico del agente.

Idioma: código e identificadores en **inglés**; interfaz, mensajes al usuario y documentación en **español**.

## 2. Modo autónomo y bloqueos externos
- Planificar y ejecutar las fases 2 a 10 de forma continua sin esperar aprobación intermedia.
- Autorizado: crear/modificar/reorganizar archivos en `LAB08/` (justificar eliminaciones en commit), instalar dependencias y herramientas a nivel de usuario (Python, PlatformIO, Firebase CLI), hacer commits y `git push` a `origin Lab08/Project_Final`, y desplegar reglas/datos solo en el proyecto Firebase de HomeIT Care cuando haya sesión iniciada.
- **Bloqueos externos** (crear proyecto Firebase, iniciar sesión, crear usuarios en consola, abrir Wokwi, conectar celular): no detener la ejecución; anotarlos en `LAB08/docs/PENDING_USER_ACTIONS.md` con pasos exactos y comando de verificación; dejar plantillas (`secrets.example.h`) y estado claro `"Firebase sin configurar"`; marcar lo no comprobado en entorno real como **"implementado, sin verificar"**.
- Las implementaciones falsas se usan **solo en pruebas**.

## 3. Restricciones obligatorias
- **Cero hardware físico:** todo componente electrónico vive en Wokwi.
- **App móvil:** Flutter ejecutado en Android (`applicationId = com.homeit.care`).
- **Único intermediario:** Firebase Realtime Database (plan Spark gratuito; prohibido Cloud Functions / Blaze).
- **Conectividad IoT:** los nodos ESP32 solo inician conexiones salientes HTTPS hacia Firebase. Sin servidor local, sin MQTT en PC, sin conexión directa Flutter -> ESP32.
- **Wokwi Community es público:** nunca guardar contraseñas ni tokens en los proyectos públicos de Wokwi ni en el repositorio.
- **Transparencia de simulación:** todos los datos de red, energía y ambiente son simulados; indicarlo claramente en UI y docs. Nunca afirmar medición física, escaneo real de LAN ni protección real.
- **Fuera de alcance:** todo lo listado en la sección 8 de `requirements.md`.

## 4. Reglas de Git
- Repositorio compartido único en la raíz; todo el proyecto vive en `LAB08/`. Prohibido modificar otros laboratorios o archivos de la raíz.
- Rama de trabajo: `Lab08/Project_Final`. Prohibido commit/merge/push sobre `main`, `push --force`, reescribir historial, `git reset --hard`, `git clean -fd`, o borrar ramas.
- Prohibido `git add .` o `git add -A` desde la raíz: usar siempre `git add LAB08/`.
- Antes de cada commit revisar `git status` y `git diff --cached --name-only` (todas las rutas deben empezar por `LAB08/`).
- Conventional Commits con alcance: `chore(lab08): ...`, `feat(lab08): ...`, `fix(lab08): ...`, `docs(lab08): ...`, `test(lab08): ...`.
- Excluir de Git: `build/`, `.dart_tool/`, `android/local.properties`, keystores, `.env`, `secrets.h`, cuentas de servicio, tokens y `.pio/`.

## 5. Arquitectura y contrato de datos
- **App Flutter (`LAB08/lib/`):** arquitectura *feature-first* (`presentation`, `domain`, `data`). Estado: Riverpod. Navegación: GoRouter. Gráficos: `fl_chart`.
- Widgets no consultan Firebase ni contienen lógica (`widget -> provider -> repository`).
- Datos inválidos/ausentes muestran error visible; datos antiguos se marcan como `"sin actualizar"` con hora de última lectura.
- **Nodos virtuales (`LAB08/firmware/`):** `energy_node` y `gateway_node`. Solo pines **ADC1 (GPIO 32, 33, 34, 35, 36, 39)** para entradas analógicas. Bucle no bloqueante con `millis()`, TLS con certificado raíz, reconexión con backoff, lógica pura desacoplada para `pio test`.
- **Contrato (`homeit/homes/home_demo/`):** definido en `LAB08/docs/api/communication-contracts.md`. Comandos `pending -> executed | rejected | expired` con reserva transaccional en `pendingCommands/{equipmentId}` e idempotencia por `commandId`. Timestamps UTC; UI en hora local.

## 6. Verificaciones por cada cambio importante
Desde `LAB08/`:
```powershell
dart format .
flutter analyze
flutter test
flutter build apk --debug
git diff --check -- .
git status
```
Si cambió firmware: `pio run` en ambos nodos y `pio test` para lógica pura. Actualizar `LAB08/docs/PROGRESS.md` y `LAB08/docs/requirements/traceability.md`.
