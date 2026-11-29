# HomeIT Care (`LAB08`)

Sistema Móvil IoT de Gestión, Monitoreo y Protección de la Infraestructura Tecnológica Doméstica para Hogares de Bajos Recursos.

> [!NOTE]
> **Prototipo simulado:** Todos los dispositivos de red, direcciones IP/MAC, métricas de latencia/pérdida, variables eléctricas y lecturas ambientales son **simulados** mediante ESP32 virtuales en Wokwi. Este sistema no realiza escaneo real de redes domésticas, mediciones eléctricas físicas ni protección efectiva de red.

## Integrantes
- Huisa Perez Willy Alexander
- Bernedo Kaseng Gabriel Alberto
- Ccahuana Larota Joshep Antony

## Objetivos
- Inventariar dispositivos conectados en una red doméstica simulada y detectar dispositivos desconocidos.
- Supervisar calidad de conectividad, variables energéticas (V, A, W, kWh) y condiciones ambientales (temperatura y humedad).
- Controlar relés virtuales de equipos domésticos con confirmación de ejecución.
- Generar alertas priorizadas con recomendaciones prácticas y consultar el historial de eventos y mediciones.
- Ofrecer una interfaz móvil en español clara y accesible para usuarios sin conocimientos técnicos.

## Arquitectura general

```mermaid
flowchart LR
    subgraph Wokwi["Simulación Wokwi (PC)"]
        EN["ESP32 Nodo Energy\n(Voltaje, 4 Corrientes, 4 Relés, Apagón, Buzzer)"]
        GN["ESP32 Nodo Gateway\n(DHT22, Gateway lógico de red, Escenarios)"]
    end

    subgraph Firebase["Firebase (Plan Spark)"]
        AUTH["Firebase Authentication"]
        RTDB["Firebase Realtime Database"]
    end

    subgraph App["App Móvil Android"]
        FL["HomeIT Care (Flutter + Riverpod + GoRouter)"]
    end

    EN -- "HTTPS REST (saliente)" --> RTDB
    GN -- "HTTPS REST (saliente)" --> RTDB
    EN -. Auth .-> AUTH
    GN -. Auth .-> AUTH
    FL <-- "SDK / Streams" --> RTDB
    FL -. Auth anónima .-> AUTH
```

## Estructura del proyecto (`LAB08/`)

```text
LAB08/
├── android/            # Proyecto Android (applicationId: com.homeit.care)
├── lib/
│   ├── main.dart
│   ├── app/            # Configuración, tema y router
│   ├── core/           # Constantes, errores, servicios, utilidades y widgets base
│   ├── features/       # dashboard, devices, network, energy, control, environment, alerts, history, settings
│   └── shared/         # Modelos, providers y widgets compartidos
├── test/               # Pruebas unitarias y de widgets
├── integration_test/   # Pruebas de integración
├── firmware/           # Nodos ESP32 (shared, energy_node, gateway_node)
├── firebase/           # Reglas de seguridad y datos semilla
├── docs/               # requirements, architecture, database, api, testing, PROGRESS.md
├── AGENTS.md           # Reglas permanentes del proyecto
├── README.md
└── pubspec.yaml
```

## Requisitos previos
- **Flutter SDK** (`>= 3.47.x`) y **Dart SDK** (`>= 3.13.x`)
- **Android SDK** con `cmdline-tools` y licencias aceptadas (`flutter doctor`)
- **Git**
- **PlatformIO** (para compilar y probar firmware de nodos ESP32 desde Fase 3)
- **Wokwi** (simulación web o extensión IDE) y **Firebase** (plan Spark)

## Instalación y verificación desde un clon limpio

```powershell
git clone https://github.com/Alex05ander2004/PlataformasEmergentes_Labs.git
cd PlataformasEmergentes_Labs
git switch Lab08/Project_Final
cd LAB08
flutter pub get
dart format --output=none --set-exit-if-changed .
flutter analyze
flutter test
flutter build apk --debug
```

## Ejecución en dispositivo Android
Con un teléfono Android conectado por USB (depuración USB habilitada):

```powershell
cd LAB08
flutter devices
flutter run
```

## Configuración de Firebase y Wokwi
*(Se documentará en detalle en las Fases 2 y 3 junto con `docs/api/communication-contracts.md` y `firebase/database.rules.json`.)*

## Limitaciones de la primera versión
- Simulación lógica y electrónica exclusivamente en Wokwi; sin hardware físico.
- Sin envío automático de notificaciones push con la app cerrada (plan Spark sin Cloud Functions; solo notificaciones locales con la app activa).
- Excluye escaneo real de LAN, medición física eléctrica, bloqueo real de intrusos y respaldo de archivos familiares (ver sección 8 de `docs/requirements/requirements.md`).
