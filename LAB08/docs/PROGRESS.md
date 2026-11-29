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

## Fase 1: Base del proyecto
- **Estado:** Completada (`e0a42c0`)
- **Hecho:**
  - Proyecto Flutter creado en `LAB08/` con `--org com.homeit --project-name care --platforms=android` (`applicationId = com.homeit.care`).
  - Estructura inicial feature-first, `.gitignore`, `AGENTS.md`, `PROGRESS.md` y `README.md`.

## Fase 2: Diseño técnico
- **Estado:** Completada (`04cf29a`, `a478ed3`)
- **Hecho:**
  - `docs/architecture/architecture.md`, `docs/api/communication-contracts.md`, `docs/database/database-design.md`, `docs/requirements/traceability.md`.
  - `firebase/database.rules.json`, `firebase/firebase.json`, `firebase/seed.json`.
  - `docs/PENDING_USER_ACTIONS.md` para pasos manuales externos.

## Fase 3: Firmware ESP32 (Wokwi + PlatformIO)
- **Estado:** Completada (verificada compilación y pruebas unitarias nativas; pendiente ejecución en Wokwi + Firebase real)
- **Hecho:**
  - `firmware/shared/`: `homeit_logic.{h,cpp}` (lógica pura sin hardware), `firebase_rest_client.{h,cpp}`, `firebase_root_ca.h`, `secrets.example.h`.
  - `firmware/energy_node/`: `diagram.json`, `wokwi.toml`, `platformio.ini`, `src/main.cpp` y 6 pruebas Unity (`pio test -e native` -> 6/6 aprobadas).
  - `firmware/gateway_node/`: `diagram.json`, `wokwi.toml`, `platformio.ini`, `src/main.cpp`.
  - Compilación `pio run -e esp32dev` exitosa en ambos nodos.

## Fases 4–8: Aplicación Flutter completa
- **Estado:** Completadas (verificadas localmente con análisis estático, pruebas y APK debug; pendiente E2E en Firebase + celular real)
- **Hecho:**
  - Base (`lib/app/`, `lib/core/`, `lib/shared/`): tema Material 3 con contraste >= 4.5:1, `GoRouter`, `Riverpod`, modelos tipados con validación estricta, `FirebaseBootstrapService` seguro sin credenciales, `LocalNotificationService` (app activa), `FirebaseHomeItRepository` con transacciones para prevenir comandos duplicados.
  - Módulos implementados: `dashboard`, `devices` (+ detalle, registro y clasificación), `network` (+ gráfico y recomendaciones), `energy` (+ detalle por equipo, corte eléctrico y gráfico), `control` (+ diálogo de confirmación para equipos críticos y estado solicitado vs confirmado), `environment` (+ gráfico), `alerts` (+ filtros, reconocimiento y badge), `history` (+ filtros por categoría y periodo) y `settings` (+ estado Firebase, nodos, modo oscuro y edición de umbrales).

## Fases 9–10: Calidad, documentación y entrega
- **Estado:** Completadas (local)
- **Hecho:**
  - 12 pruebas Flutter (`models_test.dart`, `widget_test.dart`, `features_test.dart`) y 6 pruebas nativas C++ (`pio test -e native`) aprobadas.
  - `flutter analyze`: `No issues found!`.
  - `flutter build apk --debug`: `app-debug.apk` generado.
  - Documentos creados: `docs/testing/scenarios.md`, `docs/testing/performance-report.md`, `docs/testing/usability-sheet.md` y matriz `traceability.md` actualizada.

## Decisiones registradas
- El trabajo se realiza exclusivamente dentro de `LAB08/` sobre la rama `Lab08/Project_Final`.
- Se fijó `flutter_local_notifications: ^19.5.0` junto con `coreLibraryDesugaring` (`com.android.tools:desugar_jdk_libs:2.1.4`) para compatibilidad con Android SDK 36 sin requerir `android-37`.
- Se agregó `kotlin.incremental=false` en `android/gradle.properties` para evitar fallos de caché incremental de Kotlin cuando el Pub Cache (`C:\`) y el repositorio (`E:\`) están en distintas unidades en Windows.

## Bloqueos externos pendientes (usuario)
- Ver `LAB08/docs/PENDING_USER_ACTIONS.md` para:
  1. Crear proyecto Firebase (plan Spark), habilitar Auth anónimo + correo/contraseña y desplegar reglas/seed.
  2. Ejecutar `energy_node` y `gateway_node` en dos sesiones de Wokwi.
  3. Conectar celular Android físico y ejecutar `flutter run` + escenarios E2E.
