# Acciones Pendientes del Usuario — HomeIT Care (`LAB08`)

Este documento registra únicamente los pasos que requieren intervención manual del usuario (cuentas, consola de Firebase, Wokwi y dispositivo físico Android). Todo el código, pruebas locales y documentación técnica se encuentran preparados para conectar estas piezas.

---

## 1. Proyecto Firebase (Plan Spark)

1. Crear un proyecto en [Firebase Console](https://console.firebase.google.com/) (por ejemplo `homeit-care-demo`) en el **plan gratuito Spark**.
2. Habilitar **Firebase Authentication**:
   - Activar proveedor **Anónimo** (para la app móvil Flutter).
   - Activar proveedor **Correo electrónico / Contraseña** (para los dos nodos ESP32).
3. Crear los dos usuarios de nodos en **Authentication -> Users**:
   - `node-energy@homeit.local` (anotar su `UID`)
   - `node-gateway@homeit.local` (anotar su `UID`)
4. Habilitar **Firebase Realtime Database** (modo bloqueado inicialmente).
5. Registrar la app Android en Firebase con `applicationId`: `com.homeit.care` y descargar `google-services.json` en `LAB08/android/app/google-services.json` (o generar `LAB08/lib/firebase_options.dart` con `flutterfire configure`).
6. Desplegar las reglas de seguridad y cargar datos semilla:
   ```powershell
   cd LAB08/firebase
   firebase login
   firebase use <tu-project-id>
   firebase deploy --only database
   ```
   Y cargar `LAB08/firebase/seed.json` en la raíz `/` de Realtime Database (actualizando `members/{uid}` con los UIDs reales de `node-energy`, `node-gateway` y el UID anónimo que muestra la app en **Configuración**).

**Verificación:**
```powershell
cd LAB08
flutter analyze
flutter test
```
Al abrir la app con `google-services.json` / `firebase_options.dart` configurados, en **Configuración** debe aparecer el estado **Conectado** (en lugar de **Firebase sin configurar**) y el UID anónimo para autorizarlo en `members/{uid}` con rol `admin`.

---

## 2. Simulación en Wokwi (Dos ventanas paralelas)

1. Copiar `LAB08/firmware/shared/secrets.example.h` a `LAB08/firmware/shared/secrets.h` (ignorado por Git) y completar:
   - `FIREBASE_HOST` (sin `https://`, ej. `tu-proyecto-default-rtdb.firebaseio.com`)
   - `FIREBASE_API_KEY`
   - `NODE_EMAIL` y `NODE_PASSWORD` (uno para `energy_node`, otro para `gateway_node`)
2. En **Wokwi Web** (dos pestañas):
   - Proyecto 1: importar `LAB08/firmware/energy_node/diagram.json` y el código de `energy_node` + `shared`.
   - Proyecto 2: importar `LAB08/firmware/gateway_node/diagram.json` y el código de `gateway_node` + `shared`.
   - **Importante:** En Wokwi Community (proyectos públicos), pegar las credenciales solo en la sesión de ejecución y **no guardar** `secrets.h` con contraseñas en el proyecto público.

**Verificación:** En el monitor serie de ambos nodos debe verse la autenticación HTTPS exitosa (`200 OK`) y la publicación periódica hacia `homeit/homes/home_demo/nodes/{nodeId}`.

---

## 3. Pruebas finales en celular Android físico y medición de latencia

1. Conectar el celular Android por USB con **Depuración USB** activada.
2. Ejecutar desde `LAB08/`:
   ```powershell
   flutter devices
   flutter run
   ```
3. Ejecutar los 10 escenarios de `LAB08/docs/testing/scenarios.md` con ambos nodos Wokwi activos y completar las tablas de resultados reales en:
   - `LAB08/docs/testing/performance-report.md` (10 repeticiones de telemetría, alerta, comando y consulta histórica).
   - `LAB08/docs/testing/usability-sheet.md` (evaluación con usuarios).
