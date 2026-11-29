# Arquitectura del Sistema — HomeIT Care

## 1. Visión general
HomeIT Care integra tres capas desacopladas comunicadas exclusivamente a través de **Firebase Realtime Database (RTDB)** bajo el **plan Spark** (sin Cloud Functions ni servidores locales):

1. **Nodos IoT virtuales en Wokwi (`LAB08/firmware/`):**
   - `energy_node`: ESP32 DevKit V1 con 5 potenciómetros en pines ADC1 (1 voltaje 0–250 V, 4 corrientes para router, computadora, televisor, refrigeradora), 4 relés con LED indicadores, botón de simulación de apagón y buzzer local.
   - `gateway_node`: ESP32 DevKit V1 con sensor DHT22 (temperatura/humedad), Gateway lógico de red (inventario simulado, latencia, pérdida de paquetes, escenarios), botón de dispositivo desconocido, botón de red degradada y LED de estado.
2. **Backend en la nube (`LAB08/firebase/`):**
   - **Firebase Authentication:** login anónimo para la app móvil; correo/contraseña dedicado para `node_energy` y `node_gateway`.
   - **Firebase Realtime Database:** almacenamiento en tiempo real, historial indexado, colas de comandos y reglas de seguridad estrictas por rol.
3. **Aplicación móvil Android (`LAB08/lib/`):**
   - **Flutter + Dart** con arquitectura **feature-first** (`presentation`, `domain`, `data`).
   - **Riverpod** para gestión de estado reactiva y desacoplada.
   - **GoRouter** para navegación declarativa con barra inferior (`Inicio`, `Dispositivos`, `Energía`, `Alertas`, `Más`).
   - **`fl_chart`** como única librería de gráficos (mantenida, compatible con Material 3, sin dependencias nativas pesadas).

```mermaid
flowchart TB
    subgraph PC["PC de Desarrollo / Simulación"]
        EN["Wokwi: energy_node (ESP32)"]
        GN["Wokwi: gateway_node (ESP32)"]
    end

    subgraph Cloud["Firebase (Plan Spark)"]
        AUTH["Firebase Auth\n(Anónimo + Email/Pass)"]
        RTDB["Firebase Realtime Database\nhomeit/homes/home_demo/"]
    end

    subgraph Mobile["Android (com.homeit.care)"]
        UI["Presentation (Widgets/Screens)"]
        PROV["Providers (Riverpod)"]
        REPO["Repositories (Interfaces + FirebaseImpl)"]
    end

    EN -- "HTTPS REST + Root CA" --> RTDB
    GN -- "HTTPS REST + Root CA" --> RTDB
    EN -. "Token ID" .-> AUTH
    GN -. "Token ID" .-> AUTH
    UI --> PROV --> REPO <-- "Streams / Writes" --> RTDB
    REPO -. "Anon Auth" .-> AUTH
```

## 2. Arquitectura Flutter (`LAB08/lib/`)
- **`app/`:** `HomeItApp`, `app_router.dart`, `app_theme.dart` (Material 3, tokens centralizados).
- **`core/`:**
  - `constants/`: umbrales por defecto, intervalos, rutas RTDB, recomendaciones predefinidas.
  - `errors/`: `AppException`, `DataValidationException`, `FirebaseUnavailableException`.
  - `services/`: `FirebaseBootstrapService` (detección segura si falta configuración real), `LocalNotificationService`.
  - `utils/`: formateadores de fecha local (desde UTC), validadores de MAC/IP, evaluación de calidad de red y estados.
  - `widgets/`: `HomeITAppBar`, `StatusIndicator`, `MetricCard`, `DeviceCard`, `AlertCard`, `EnergyChart`, `NetworkStatusCard`, `EnvironmentCard`, `EmptyState`, `LoadingState`, `ErrorState`, `ConfirmationDialog`, `SectionHeader`.
- **`shared/`:**
  - `models/`: los 10 modelos tipados con validación estricta (`HomeDevice`, `Equipment`, `NetworkMetrics`, `EnergyMeasurement`, `EnvironmentMeasurement`, `Alert`, `DeviceCommand`, `SystemEvent`, `HomeConfiguration`, `NodeStatus`).
  - `repositories/`: interfaces abstractas e implementaciones Firebase RTDB.
  - `providers/`: providers globales de Firebase, estado de conexión, configuración y alertas pendientes.
- **`features/`:** 9 módulos independientes (`dashboard`, `devices`, `network`, `energy`, `control`, `environment`, `alerts`, `history`, `settings`).

## 3. Resiliencia y manejo de fallos
- **Sin Firebase configurado:** `FirebaseBootstrapService` detecta ausencia de configuración real y la app arranca mostrando banner/estado claro **"Firebase sin configurar"** sin crashear (RNF-018, RNF-019).
- **Datos antiguos ("sin actualizar"):** si `nowUtc - lastUpdatedUtc > 15 s` (configurable), el nodo o telemetría se marca como desconectado / `"sin actualizar"` mostrando la hora local de la última lectura (RN-006).
- **Operación local autónoma en ESP32 (RN-010):** el corte por apagón, el control de relés y el buzzer operan con `millis()` sin depender de Firebase. Al restablecerse el suministro, `energy_node` restaura el estado previo de los relés y registra el evento de recuperación (RF-039).
- **Comandos idempotentes y atómicos (RN-005, RNF-010):** reserva transaccional en `pendingCommands/{equipmentId}`; el nodo ignora `commandId` ya ejecutado o expirado.

## 4. Decisiones técnicas registradas
- **Librería de gráficos:** `fl_chart` (única librería, activa, soporta líneas de latencia/temperatura y barras/comparativas de consumo energético).
- **Notificaciones:** `flutter_local_notifications` únicamente con la app activa; sin FCM automático con app cerrada por restricción del plan Spark (sin Cloud Functions).
- **Factor de potencia:** se asume `FP = 1.0` (`P = V × I`) en la simulación energética, documentado en UI y contratos.
