import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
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

export async function buildApp({ config, db, hub = new RealtimeHub() }: BuildAppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test',
    trustProxy: true, // Required behind Caddy / DNS reverse proxy
  });

  await app.register(cors, {
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(jwt, {
    secret: config.jwtSecret,
  });

  await app.register(websocket, {
    options: { maxPayload: 1024 * 1024 },
  });

  const store = createHomeStore(db);

  app.get('/health', async (_req, reply) => {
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
  });

  registerAuthRoutes(app, db, config);
  registerHomeRoutes(app, store, hub);
  registerWsRoute(app, store, hub);

  return app;
}
