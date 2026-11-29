# HomeIT Care Backend (Fastify + PostgreSQL + WebSockets)

Servicio de backend propio que reemplaza completamente a Firebase Auth y Firebase Realtime Database en `LAB08`, con tiempo real vía **WebSockets**, transacciones atómicas en **PostgreSQL 16** y listo para desplegar en **Dokploy** (Traefik + DNS/HTTPS).

## Despliegue en Dokploy

1. Crea un servicio tipo **Compose** en Dokploy apuntando al repositorio con ruta `LAB08/backend/docker-compose.yml`.
2. En **Environment**, pega las variables de `.env.example` cambiando `POSTGRES_PASSWORD`, `JWT_SECRET` y `APP_CLIENT_KEY`.
3. En **Domains**, agrega tu dominio DNS (ej. `iot.tudominio.com`) apuntando a:
   - **Service Name:** `api`
   - **Container Port:** `3000`
   - **HTTPS:** activado (Let's Encrypt)
4. Despliega y verifica:
   - Healthcheck: `https://iot.tudominio.com/health`
   - **Swagger UI (documentación interactiva):** `https://iot.tudominio.com/docs`
   - **OpenAPI JSON:** `https://iot.tudominio.com/docs/json`
   - Fastify ya tiene `trustProxy: true` habilitado para Traefik/Dokploy y soporta WebSockets (`wss://iot.tudominio.com/ws`).

## Conexión desde la App Flutter (`LAB08/`)

```powershell
cd LAB08
flutter pub get
flutter run --dart-define=API_BASE_URL=https://iot.tudominio.com --dart-define=APP_CLIENT_KEY=homeit-demo-client-key
```

## Conexión desde los nodos ESP32 en Wokwi (`LAB08/firmware/`)

Copia `firmware/shared/secrets.example.h` como `secrets.h` y configura:
- `BACKEND_BASE_URL`: `"https://iot.tudominio.com"`
- `NODE_EMAIL` / `NODE_PASSWORD`:
  - `energy_node`: `node-energy@homeit.local` / `EnergyNode2026!` (o la definida en Dokploy)
  - `gateway_node`: `node-gateway@homeit.local` / `GatewayNode2026!` (o la definida en Dokploy)

El certificado raíz **ISRG Root X1 (Let's Encrypt)** ya está incluido en `firmware/shared/firebase_root_ca.h`, compatible con el TLS automático de Dokploy/Traefik.
