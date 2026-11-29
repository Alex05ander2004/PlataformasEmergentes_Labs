# Matriz de Trazabilidad de Requerimientos — HomeIT Care

Estados posibles:
- `Planificado`: asignado a fase, pendiente de implementación.
- `En progreso`: implementación parcial.
- `Implementado, sin verificar`: código y pruebas unitarias locales listos, pendiente verificación en Firebase/Wokwi/celular real.
- `Verificado (local)`: verificado con pruebas automatizadas y compilación local.
- `Verificado (E2E)`: demostrado de extremo a extremo en hardware/Firebase real.

---

## 1. Requerimientos Funcionales del Sistema (RF-001 a RF-059)

| ID | Requerimiento | Fase | Archivos / Módulos | Prueba / Evidencia | Estado |
|---|---|---|---|---|---|
| RF-001 | Registro de dispositivos | 5 | `features/devices`, `database.rules.json` | `register_device_dialog.dart`, `widget_test.dart` | Implementado, sin verificar |
| RF-002 | Generación de dispositivos simulados | 5 | `firmware/gateway_node` | `pio run` | Implementado, sin verificar |
| RF-003 | Actualización del inventario | 5 | `firmware/gateway_node`, `devices` | `pio run`, `widget_test.dart` | Implementado, sin verificar |
| RF-004 | Identificación de dispositivos desconocidos | 5 | `firmware/gateway_node`, `devices` | `pio run`, `widget_test.dart` | Implementado, sin verificar |
| RF-005 | Clasificación de dispositivos | 5 | `features/devices` | `features_test.dart` | Verificado (local) |
| RF-006 | Consulta de dispositivos | 5 | `features/devices` | `widget_test.dart` | Verificado (local) |
| RF-007 | Actualización del estado | 5 | `features/devices`, `shared/repositories` | `widget_test.dart` | Implementado, sin verificar |
| RF-008 | Registro de eventos de red | 5 | `firmware/gateway_node`, `features/history` | `features_test.dart` | Implementado, sin verificar |
| RF-009 | Generación de métricas de red | 5 | `firmware/gateway_node` | `pio test` (`test_network_quality_evaluation`) | Verificado (local) |
| RF-010 | Actualización de métricas | 5 | `firmware/gateway_node` | `pio run` | Implementado, sin verificar |
| RF-011 | Visualización de calidad de red | 5 | `features/network` | `network_status_card.dart` | Implementado, sin verificar |
| RF-012 | Detección de degradación | 5 | `firmware/gateway_node`, `features/network` | `pio test` | Verificado (local) |
| RF-013 | Registro de métricas | 5 | `firmware/gateway_node`, `features/network` | `firebase_homeit_repository.dart` | Implementado, sin verificar |
| RF-014 | Recomendaciones de conectividad | 5 | `features/network`, `core/constants` | `app_constants.dart` | Implementado, sin verificar |
| RF-015 | Lectura de voltaje simulado | 6 | `firmware/energy_node` | `pio test` (`test_scale_adc_to_voltage`), `pio run` | Verificado (local) |
| RF-016 | Lectura de corriente simulada | 6 | `firmware/energy_node` | `pio run` | Implementado, sin verificar |
| RF-017 | Cálculo de potencia | 6 | `firmware/energy_node`, `firmware/shared` | `pio test` (`test_compute_power_and_energy`) | Verificado (local) |
| RF-018 | Cálculo de consumo energético (kWh) | 6 | `firmware/energy_node`, `firmware/shared` | `pio test` (`test_compute_power_and_energy`) | Verificado (local) |
| RF-019 | Identificación de equipos | 6 | `firmware/energy_node`, `features/energy` | `widget_test.dart` | Verificado (local) |
| RF-020 | Transmisión de mediciones | 6 | `firmware/energy_node` | `pio run` | Implementado, sin verificar |
| RF-021 | Visualización energética | 6 | `features/energy` | `widget_test.dart` | Verificado (local) |
| RF-022 | Detección de consumo anormal | 6 | `firmware/energy_node`, `features/energy` | `pio run`, `energy_screen.dart` | Implementado, sin verificar |
| RF-023 | Generación de alertas energéticas | 6 | `firmware/energy_node`, `features/alerts` | `pio run` | Implementado, sin verificar |
| RF-024 | Control remoto de equipos | 6 | `features/control` | `features_test.dart` | Verificado (local) |
| RF-025 | Transmisión de comandos | 6 | `features/control`, `shared/repositories` | `features_test.dart` | Implementado, sin verificar |
| RF-026 | Ejecución de comandos | 6 | `firmware/energy_node` | `pio test` (`test_command_validation_and_idempotency`) | Verificado (local) |
| RF-027 | Confirmación de ejecución | 6 | `firmware/energy_node`, `features/control` | `pio test`, `control_screen.dart` | Implementado, sin verificar |
| RF-028 | Visualización de estado (on/off/unknown) | 6 | `features/control` | `equipment.dart`, `control_screen.dart` | Verificado (local) |
| RF-029 | Registro de operaciones | 6 | `features/control`, `features/history` | `control_screen.dart` | Implementado, sin verificar |
| RF-030 | Lectura de temperatura (DHT22) | 5/7 | `firmware/gateway_node` | `pio run` | Implementado, sin verificar |
| RF-031 | Lectura de humedad (DHT22) | 5/7 | `firmware/gateway_node` | `pio run` | Implementado, sin verificar |
| RF-032 | Transmisión ambiental | 5/7 | `firmware/gateway_node` | `pio run` | Implementado, sin verificar |
| RF-033 | Visualización ambiental | 7 | `features/environment` | `widget_test.dart` | Verificado (local) |
| RF-034 | Detección ambiental anormal | 7 | `firmware/gateway_node`, `features/environment` | `pio test` (`test_environment_abnormal`) | Verificado (local) |
| RF-035 | Alertas ambientales | 7 | `firmware/gateway_node`, `features/alerts` | `pio run` | Implementado, sin verificar |
| RF-036 | Simulación de interrupciones eléctricas | 6 | `firmware/energy_node` | `pio run` | Implementado, sin verificar |
| RF-037 | Detección de interrupción | 6 | `firmware/energy_node`, `features/energy` | `pio run`, `energy_screen.dart` | Implementado, sin verificar |
| RF-038 | Notificación de interrupción | 7 | `features/alerts`, `core/services` | `local_notification_service.dart` | Implementado, sin verificar |
| RF-039 | Registro de recuperación | 6 | `firmware/energy_node`, `features/history` | `pio run` | Implementado, sin verificar |
| RF-040 | Generación centralizada de alertas | 7 | `firmware/*`, `features/alerts` | `widget_test.dart`, `features_test.dart` | Implementado, sin verificar |
| RF-041 | Clasificación de alertas | 7 | `shared/models/alert.dart`, `features/alerts` | `models_test.dart` | Verificado (local) |
| RF-042 | Visualización de alertas | 7 | `features/alerts`, `core/widgets/alert_card.dart` | `widget_test.dart` | Verificado (local) |
| RF-043 | Consulta del historial de alertas | 7/8 | `features/alerts`, `features/history` | `features_test.dart` | Verificado (local) |
| RF-044 | Reconocimiento de alertas | 7 | `features/alerts` | `features_test.dart` | Verificado (local) |
| RF-045 | Recomendaciones automáticas | 7 | `core/constants`, `features/alerts` | `models_test.dart` | Verificado (local) |
| RF-046 | Actualización de alertas | 7 | `features/alerts`, `shared/repositories` | `features_test.dart` | Implementado, sin verificar |
| RF-047 | Almacenamiento de telemetría | 2/8 | `communication-contracts.md`, `database.rules.json` | `scenarios.md` | Implementado, sin verificar |
| RF-048 | Almacenamiento de dispositivos | 2/5 | `communication-contracts.md`, `seed.json` | `firebase_homeit_repository.dart` | Implementado, sin verificar |
| RF-049 | Almacenamiento de alertas | 2/7 | `communication-contracts.md`, `database.rules.json` | `firebase_homeit_repository.dart` | Implementado, sin verificar |
| RF-050 | Almacenamiento de comandos | 2/6 | `communication-contracts.md`, `database.rules.json` | `firebase_homeit_repository.dart` | Implementado, sin verificar |
| RF-051 | Consulta histórica | 8 | `features/history` | `features_test.dart` | Verificado (local) |
| RF-052 | Filtrado de registros | 8 | `features/history` | `features_test.dart` | Verificado (local) |
| RF-053 | Conexión a Internet (Wi-Fi Wokwi) | 3 | `firmware/shared` | `pio run` | Implementado, sin verificar |
| RF-054 | Comunicación HTTPS con Firebase | 3 | `firmware/shared` | `pio run` | Implementado, sin verificar |
| RF-055 | Recepción de comandos saliente | 3/6 | `firmware/energy_node` | `pio test`, `pio run` | Implementado, sin verificar |
| RF-056 | Sincronización con Flutter | 4/8 | `shared/repositories`, `shared/providers` | `widget_test.dart` | Implementado, sin verificar |
| RF-057 | Estado de conectividad | 8 | `features/settings`, `features/dashboard` | `widget_test.dart` | Verificado (local) |
| RF-058 | Recuperación de comunicación | 3/8 | `firmware/shared` | `pio test` (`test_backoff_capped`) | Verificado (local) |
| RF-059 | Gestión de errores | 4/8 | `core/errors`, `firmware/shared` | `models_test.dart` | Verificado (local) |

---

## 2. Requerimientos Funcionales Específicos de Flutter (RFF-001 a RFF-033)

| ID | Requerimiento | Fase | Archivos / Módulos | Prueba / Evidencia | Estado |
|---|---|---|---|---|---|
| RFF-001 | Panel principal (dashboard) | 7 | `features/dashboard` | `widget_test.dart` | Verificado (local) |
| RFF-002 | Navegación | 4 | `app/router/app_router.dart` | `widget_test.dart` | Verificado (local) |
| RFF-003 | Actualización de información | 4/7 | `shared/providers` | `widget_test.dart` | Verificado (local) |
| RFF-004 | Indicadores de estado | 4 | `core/widgets/status_indicator.dart` | `widget_test.dart` | Verificado (local) |
| RFF-005 | Lenguaje comprensible en español | 4–8 | Todos los módulos UI | Revisión UI y tests | Verificado (local) |
| RFF-006 | Listado de dispositivos | 5 | `features/devices` | `widget_test.dart` | Verificado (local) |
| RFF-007 | Detalle del dispositivo | 5 | `features/devices` | `features_test.dart` | Verificado (local) |
| RFF-008 | Clasificación manual | 5 | `features/devices` | `features_test.dart` | Verificado (local) |
| RFF-009 | Registro de dispositivos | 5 | `features/devices` | `register_device_dialog.dart` | Implementado, sin verificar |
| RFF-010 | Indicador de nuevos dispositivos | 5 | `features/devices` | `device_card.dart` | Verificado (local) |
| RFF-011 | Panel de conectividad | 5 | `features/network` | `network_screen.dart` | Implementado, sin verificar |
| RFF-012 | Estado de red | 5 | `features/network` | `network_status_card.dart` | Verificado (local) |
| RFF-013 | Historial de conectividad | 5 | `features/network` | `network_screen.dart` | Implementado, sin verificar |
| RFF-014 | Recomendaciones de red | 5 | `features/network` | `network_screen.dart` | Implementado, sin verificar |
| RFF-015 | Panel energético | 6 | `features/energy` | `widget_test.dart` | Verificado (local) |
| RFF-016 | Detalle energético | 6 | `features/energy` | `widget_test.dart` | Verificado (local) |
| RFF-017 | Comparación de consumo | 6 | `features/energy` | `energy_screen.dart` | Verificado (local) |
| RFF-018 | Indicadores de anomalías | 6 | `features/energy` | `energy_screen.dart` | Implementado, sin verificar |
| RFF-019 | Visualización gráfica | 6 | `core/widgets/energy_chart.dart` | `energy_chart.dart` | Verificado (local) |
| RFF-020 | Acciones de control | 6 | `features/control` | `features_test.dart` | Verificado (local) |
| RFF-021 | Confirmación de operación | 6 | `features/control` | `features_test.dart` | Verificado (local) |
| RFF-022 | Estado del equipo (solicitado vs confirmado) | 6 | `features/control` | `control_screen.dart` | Verificado (local) |
| RFF-023 | Prevención de operaciones duplicadas | 6 | `features/control`, `shared/repositories` | `firebase_homeit_repository.dart` | Implementado, sin verificar |
| RFF-024 | Centro de alertas | 7 | `features/alerts` | `widget_test.dart`, `features_test.dart` | Verificado (local) |
| RFF-025 | Detalle de alerta | 7 | `features/alerts` | `alert_card.dart` | Verificado (local) |
| RFF-026 | Reconocimiento de alertas | 7 | `features/alerts` | `features_test.dart` | Verificado (local) |
| RFF-027 | Indicador de alertas pendientes | 7 | `app/router`, `features/alerts` | `app_router.dart` | Verificado (local) |
| RFF-028 | Notificaciones al usuario (app activa) | 7 | `core/services/local_notification_service.dart` | `local_notification_service.dart` | Implementado, sin verificar |
| RFF-029 | Historial de actividad | 8 | `features/history` | `features_test.dart` | Verificado (local) |
| RFF-030 | Filtros históricos | 8 | `features/history` | `features_test.dart` | Verificado (local) |
| RFF-031 | Configuración de umbrales | 8 | `features/settings` | `settings_screen.dart` | Implementado, sin verificar |
| RFF-032 | Preferencias de visualización | 8 | `features/settings` | `settings_screen.dart`, `darkModeProvider` | Verificado (local) |
| RFF-033 | Información de conexión | 8 | `features/settings` | `settings_screen.dart` | Verificado (local) |

---

## 3. Requerimientos No Funcionales (RNF-001 a RNF-036)

| ID | Requerimiento | Fase | Mecanismo / Verificación | Estado |
|---|---|---|---|---|
| RNF-001 | Tiempo de actualización <= 5 s | 3/9 | Intervalo 3 s + `performance-report.md` | Implementado, sin verificar |
| RNF-002 | Tiempo de notificación <= 5 s | 7/9 | Stream RTDB + `performance-report.md` | Implementado, sin verificar |
| RNF-003 | Procesamiento no bloqueante en ESP32 | 3 | `millis()` sin `delay()` bloqueante | Verificado (local) |
| RNF-004 | Navegación fluida | 4 | GoRouter + Riverpod (`widget_test.dart`) | Verificado (local) |
| RNF-005 | Consultas históricas <= 3 s | 8/9 | `.indexOn` + `limitToLast(100)` | Implementado, sin verificar |
| RNF-006 | HTTPS obligatorio | 2/3 | `WiFiClientSecure` + Root CA | Implementado, sin verificar |
| RNF-007 | Sin secretos en repositorios | 1–10 | `.gitignore`, `secrets.example.h` | Verificado (local) |
| RNF-008 | Control de acceso Firebase | 2/9 | `firebase/database.rules.json` | Implementado, sin verificar |
| RNF-009 | Validación de datos | 2/4 | `.validate` + modelos tipados (`models_test.dart`) | Verificado (local) |
| RNF-010 | Protección de comandos | 2/6 | `pendingCommands` + `commandId` idempotente | Verificado (local) |
| RNF-011 | Datos ficticios únicamente | 2–10 | `seed.json` + simulador | Verificado (local) |
| RNF-012 | Facilidad de uso | 4–9 | UI clara + `usability-sheet.md` | Implementado, sin verificar |
| RNF-013 | Idioma español en UI | 4–8 | Textos en español | Verificado (local) |
| RNF-014 | Consistencia visual | 4 | `app_theme.dart` Material 3 | Verificado (local) |
| RNF-015 | Comprensión de alertas | 7 | Qué ocurrió + equipo + recomendación | Verificado (local) |
| RNF-016 | Accesibilidad visual (>= 4.5:1, icono+texto) | 4 | `app_theme.dart` + `StatusIndicator` | Verificado (local) |
| RNF-017 | Prevención de errores (confirmación) | 6 | `ConfirmationDialog` en equipos críticos (`features_test.dart`) | Verificado (local) |
| RNF-018 | Gestión de desconexiones | 8 | Banner de estado y nodos offline | Verificado (local) |
| RNF-019 | Integridad de estados ("sin actualizar") | 8 | Marca de tiempo + estado stale > 15 s (`models_test.dart`) | Verificado (local) |
| RNF-020 | Recuperación de conexión ESP32 | 3 | Backoff exponencial en `firmware/shared` (`pio test`) | Verificado (local) |
| RNF-021 | Persistencia histórica en Firebase | 2/8 | `telemetry/history/*`, `events/*` | Implementado, sin verificar |
| RNF-022 | Operación independiente de nodos | 3/6 | Reglas locales en ESP32 sin Firebase | Verificado (local) |
| RNF-023 | Modularidad | 1/4 | Arquitectura feature-first | Verificado (local) |
| RNF-024 | Reutilización | 4 | `core/widgets`, `firmware/shared` | Verificado (local) |
| RNF-025 | Facilidad de mantenimiento | 1–10 | Código en inglés, docstrings, `flutter analyze` | Verificado (local) |
| RNF-026 | Escalabilidad lógica | 2/4 | Interfaces y modelos extensibles | Verificado (local) |
| RNF-027 | Separación de responsabilidades | 2 | App / Firebase / 2 nodos | Verificado (local) |
| RNF-028 | Compatibilidad Android | 1 | `flutter build apk --debug` | Verificado (local) |
| RNF-029 | Compatibilidad de comunicación | 2 | `communication-contracts.md` | Verificado (local) |
| RNF-030 | Compatibilidad Wokwi | 3 | `diagram.json` + `wokwi.toml` + `pio run` | Verificado (local) |
| RNF-031 | Independencia de hardware físico | 1–10 | 100% simulado en Wokwi | Verificado (local) |
| RNF-032 | Trazabilidad | 2 | IDs + UTC timestamps | Verificado (local) |
| RNF-033 | Consistencia de datos | 2/4 | Unidades explícitas y validación | Verificado (local) |
| RNF-034 | Evaluabilidad | 9 | `scenarios.md` | Verificado (local) |
| RNF-035 | Transparencia de simulación | 4/8 | Etiquetas y aviso en Settings/README | Verificado (local) |
| RNF-036 | Reproducibilidad | 9 | `seed.json` + `scenarios.md` | Verificado (local) |

---

## 4. Reglas de Negocio (RN-001 a RN-010)

| ID | Regla | Fase | Implementación | Estado |
|---|---|---|---|---|
| RN-001 | Dispositivo conocido vs desconocido | 5 | `HomeDevice.recognitionStatus` (`models_test.dart`) | Verificado (local) |
| RN-002 | Identificación por MAC + ID interno | 5 | `HomeDevice.mac` + `internalId` | Verificado (local) |
| RN-003 | Clasificación de alertas por gravedad | 7 | `AlertPriority` + umbrales | Verificado (local) |
| RN-004 | Potencia `V×I` y consumo en kWh | 6 | `homeit_logic` + `EnergyMeasurement` (`pio test`) | Verificado (local) |
| RN-005 | Comando ejecutado solo tras confirmación | 6 | `confirmedState` vs `requestedState` | Verificado (local) |
| RN-006 | Nodo desconectado > 15 s / "sin actualizar" | 8 | `NodeStatus` + `nodeOfflineTimeoutMs` (`models_test.dart`) | Verificado (local) |
| RN-007 | Recomendación predefinida por alerta | 7 | `AppConstants.recommendationForAlertType` (`models_test.dart`) | Verificado (local) |
| RN-008 | Conservación de historial con fecha/ID/estado | 8 | `events/*`, `commands/*`, `alerts/*` | Implementado, sin verificar |
| RN-009 | Ningún valor Wokwi presentado como físico | 4–10 | `SimulationNoticeBanner` + `README.md` | Verificado (local) |
| RN-010 | Reglas locales independientes de Firebase/app | 6 | `energy_node` y `gateway_node` | Verificado (local) |
