import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config.js';
import type { Database } from './db/pool.js';
import { createHomeStore } from './db/store.js';
import { RealtimeHub } from './realtime/hub.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerHomeRoutes } from './routes/homes.js';
import { registerWsRoute } from './routes/ws.js';

export interface BuildAppDeps {
  config: AppConfig;
  db: Database;
  hub?: RealtimeHub;
}

const API_DESCRIPTION = `
Backend propio de **HomeIT Care (LAB08)** sobre Fastify + PostgreSQL 16 + WebSockets (reemplazo de Firebase RTDB).

### Autenticación (JWT Bearer)
1. **App Flutter:** llama a \`POST /api/v1/auth/anonymous\` con \`clientKey\` y usa el \`token\` recibido en el botón **Authorize** (\`Bearer <token>\`).
2. **Nodos ESP32 (Wokwi):** llaman a \`POST /api/v1/auth/login\` con \`node-energy@homeit.local\` o \`node-gateway@homeit.local\`.

### Control de acceso por rol (RBAC)
- \`admin\`: lectura total, \`configuration\`, \`devices\`, cambio de estado en \`alerts\`, creación atómica de \`commands\`, \`events\`.
- \`member\`: solo lectura.
- \`node_energy\`: \`nodes/energy\`, \`equipment/*\`, \`telemetry/*/energy\`, \`alerts\`, \`commands/*\` (actualización), \`pendingCommands/*\` (liberación), \`events\`.
- \`node_gateway\`: \`nodes/gateway\`, \`devices/*\`, \`telemetry/*/{network,environment}\`, \`alerts\`, \`events\`.

### Canal WebSocket en tiempo real
Conecta a: \`wss://<tu-dominio>/ws?homeId=home_demo&token=<JWT>\`
- Al conectar envía inmediatamente un evento \`snapshot\` con el estado completo del hogar.
- Luego emite eventos incrementales: \`configuration\`, \`nodes\`, \`devices\`, \`equipment\`, \`telemetry.network\`, \`telemetry.energy\`, \`telemetry.environment\`, \`alerts\`, \`commands\`.
- Keepalive: envía \`"ping"\` y responde \`{"type":"pong",...}\`.

### Timestamps del servidor
Cualquier campo de timestamp acepta epoch UTC en milisegundos **o** el marcador \`{".sv": "timestamp"}\` (usado por los ESP32 sin NTP), que el servidor reemplaza automáticamente por \`Date.now()\`.
`.trim();

export async function buildApp({ config, db, hub = new RealtimeHub() }: BuildAppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test',
    trustProxy: true, // Required behind Traefik/Dokploy reverse proxy
    ajv: {
      customOptions: {
        keywords: ['example'],
      },
    },
  });

  await app.register(cors, {
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(jwt, {
    secret: config.jwtSecret,
  });

  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'HomeIT Care IoT API',
        version: '1.0.0',
        description: API_DESCRIPTION,
      },
      tags: [
        { name: 'Health', description: 'Estado del servicio y base de datos' },
        { name: 'Auth', description: 'Inicio de sesión de nodos ESP32 y sesión anónima de la app móvil' },
        { name: 'Snapshot', description: 'Sincronización completa del estado del hogar' },
        { name: 'Configuration', description: 'Umbrales e intervalos de muestreo del hogar' },
        { name: 'Nodes', description: 'Heartbeats de salud de los nodos ESP32 (energy / gateway)' },
        { name: 'Devices', description: 'Inventario de dispositivos de red y clasificación' },
        { name: 'Equipment', description: 'Equipos eléctricos controlables por relé (router, computer, tv, fridge)' },
        { name: 'Telemetry', description: 'Telemetría actual e historial indexado (network, energy, environment)' },
        { name: 'Alerts', description: 'Alertas priorizadas por episodio y gestión de estado' },
        { name: 'Commands', description: 'Comandos atómicos e idempotentes hacia el nodo energético' },
        { name: 'Events', description: 'Bitácora histórica de eventos del sistema' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'JWT obtenido en /api/v1/auth/login o /api/v1/auth/anonymous',
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  });

  await app.register(websocket, {
    options: { maxPayload: 1024 * 1024 },
  });

  const store = createHomeStore(db);

  app.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'Verificar estado del backend y PostgreSQL',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              service: { type: 'string', example: 'homeit-care-backend' },
              wsClients: { type: 'integer', example: 2 },
              timestamp: { type: 'integer', example: 1764380000000 },
            },
          },
          503: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'degraded' },
              error: { type: 'string', example: 'Database unavailable' },
            },
          },
        },
      },
    },
    async (_req, reply) => {
      try {
        await db.pool.query('SELECT 1');
        return {
          status: 'ok',
          service: 'homeit-care-backend',
          wsClients: hub.clientCount(),
          timestamp: Date.now(),
        };
      } catch (err) {
        app.log.error({ err }, 'Healthcheck DB query failed');
        return reply.code(503).send({ status: 'degraded', error: 'Database unavailable' });
      }
    },
  );

  registerAuthRoutes(app, db, config);
  registerHomeRoutes(app, store, hub);
  registerWsRoute(app, store, hub);

  return app;
}
