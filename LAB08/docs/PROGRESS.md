# Progreso del Proyecto — HomeIT Care (`LAB08`)

**Rama activa:** `Lab08/Project_Final`
**Última actualización:** 2026-11-28

---

## Fase 0: Diagnóstico de entorno y repositorio
- **Estado:** Completada
- **Hecho:**
  - Verificación de Flutter `3.47.9`, Dart `3.13.7`, Git `2.49.0.windows.1`.
  - Verificación de `origin` (`https://github.com/Alex05ander2004/PlataformasEmergentes_Labs.git`) y creación de rama `Lab08/Project_Final`.
  - Instalación de Android `cmdline-tools` y aceptación de licencias (`flutter doctor -v` con Android toolchain en verde).
  - Incorporación y lectura completa de `LAB08/docs/requirements/requirements.md`.
- **Pendiente / Notas:**
  - El celular físico con depuración USB se conectará únicamente en la fase final de pruebas.
  - PlatformIO (`pio`) se instalará o verificará antes de iniciar la Fase 3 (nodos ESP32).

## Fase 1: Base del proyecto
- **Estado:** Completada
- **Hecho:**
  - Proyecto Flutter creado en `LAB08/` con `--org com.homeit --project-name care --platforms=android` (`applicationId = com.homeit.care`).
  - Estructura inicial creada (`lib/app`, `lib/core`, `lib/features/*`, `lib/shared`, `integration_test`, `firmware`, `firebase`, `docs`).
  - Configuración de `LAB08/.gitignore`, `LAB08/AGENTS.md` (4 954 caracteres), `LAB08/docs/PROGRESS.md` y `LAB08/README.md`.
  - Verificaciones aprobadas: `dart format .`, `flutter analyze` (`No issues found!`), `flutter test` (`All tests passed!`) y `flutter build apk --debug` (`app-debug.apk` generado).
  - Commit `chore(lab08): initialize HomeIT Care project` en `Lab08/Project_Final`.
- **Pendiente:**
  - Fase 2: Diseño técnico (arquitectura, contrato de datos `docs/api/communication-contracts.md`, reglas de Firebase y matriz de trazabilidad `docs/requirements/traceability.md`).

## Fase 2: Diseño técnico
- **Estado:** Completada
- **Hecho:**
  - `LAB08/docs/architecture/architecture.md` con arquitectura de 3 capas, diagramas Mermaid y decisiones técnicas (`fl_chart`, `flutter_local_notifications` solo app activa, `FP = 1.0`).
  - `LAB08/docs/api/communication-contracts.md` con rutas bajo `homeit/homes/home_demo/`, frecuencias, ciclo de vida de comandos, IDs deterministas de alertas y ejemplos JSON.
  - `LAB08/firebase/database.rules.json`, `LAB08/firebase/firebase.json`, `LAB08/firebase/seed.json` y `LAB08/docs/database/database-design.md`.
  - `LAB08/docs/requirements/traceability.md` con la matriz completa (RF-001–059, RFF-001–033, RNF-001–036, RN-001–010).
- **Pendiente:**
  - Fase 3: Firmware base ESP32 (PlatformIO + lógica pura + cliente HTTPS + `secrets.example.h`).

## Decisiones registradas
- El trabajo se realiza sobre la rama `Lab08/Project_Final`.
- Las pruebas en dispositivo Android físico se difieren hasta la fase final; durante el desarrollo se validará compilación (`apk --debug`), análisis estático y pruebas automatizadas.

## Bloqueos actuales
- Ninguno para Fase 1. Para Fase 3 se requerirá PlatformIO y configuración de proyecto Firebase (plan Spark).
