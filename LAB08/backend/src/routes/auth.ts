import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import type { AppConfig } from '../config.js';
import type { Database } from '../db/pool.js';
import { AnonymousAuthBodySchema, LoginBodySchema, type UserRole } from '../schemas.js';

const authResponseSchema = {
  type: 'object',
  properties: {
    token: { type: 'string', description: 'JWT para usar en Authorization: Bearer <token>' },
    uid: { type: 'string', example: 'uid_node_energy' },
    role: { type: 'string', enum: ['admin', 'member', 'node_energy', 'node_gateway'] },
    homeId: { type: 'string', example: 'home_demo' },
    expiresIn: { type: 'integer', example: 3600 },
  },
};

export function registerAuthRoutes(app: FastifyInstance, db: Database, config: AppConfig) {
  // Email + password login (used by ESP32 nodes and optional admin login)
  app.post(
    '/api/v1/auth/login',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Iniciar sesión con correo y contraseña (nodos ESP32 / admin)',
        description:
          'Usado por `energy_node` (`node-energy@homeit.local`), `gateway_node` (`node-gateway@homeit.local`) o cuentas `admin`.',
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'node-energy@homeit.local' },
            password: { type: 'string', example: 'EnergyNode2026!' },
          },
        },
        response: {
          200: authResponseSchema,
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request, reply) => {
      const parsed = LoginBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Credenciales inválidas.', details: parsed.error.flatten() });
      }

      const email = parsed.data.email.toLowerCase();
      const res = await db.pool.query(
        `SELECT uid, home_id, password_hash, role, display_name FROM users WHERE email = $1`,
        [email],
      );
      if (res.rowCount === 0) {
        return reply.code(401).send({ error: 'Correo o contraseña incorrectos.' });
      }

      const row = res.rows[0];
      const valid = await bcrypt.compare(parsed.data.password, row.password_hash as string);
      if (!valid) {
        return reply.code(401).send({ error: 'Correo o contraseña incorrectos.' });
      }

      const token = app.jwt.sign(
        {
          uid: row.uid as string,
          role: row.role as UserRole,
          homeId: row.home_id as string,
          displayName: row.display_name as string,
        },
        { expiresIn: config.jwtExpiresIn },
      );

      return reply.send({
        token,
        uid: row.uid as string,
        role: row.role as string,
        homeId: row.home_id as string,
        expiresIn: 3600,
      });
    },
  );

  // Anonymous app session (equivalent to Firebase Anonymous Auth for the mobile app)
  app.post(
    '/api/v1/auth/anonymous',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Crear sesión anónima para la app móvil Flutter',
        description:
          'Equivalente a Firebase Anonymous Auth. Valida `clientKey` contra `APP_CLIENT_KEY` y emite un JWT válido por 24 horas.',
        body: {
          type: 'object',
          properties: {
            clientKey: { type: 'string', example: 'homeit-demo-client-key' },
            homeId: { type: 'string', example: 'home_demo' },
            displayName: { type: 'string', example: 'App Móvil HomeIT' },
          },
        },
        response: {
          200: authResponseSchema,
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request, reply) => {
      const parsed = AnonymousAuthBodySchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Solicitud inválida.' });
      }

      if (config.appClientKey && parsed.data.clientKey !== config.appClientKey) {
        return reply.code(401).send({ error: 'Clave de cliente inválida.' });
      }

      const homeId = parsed.data.homeId ?? config.defaultHomeId;
      const uid = `uid_app_${randomUUID().slice(0, 8)}`;
      const role: UserRole = 'admin';
      const displayName = parsed.data.displayName ?? 'App Móvil HomeIT';

      const token = app.jwt.sign(
        { uid, role, homeId, displayName },
        { expiresIn: '24h' },
      );

      return reply.send({
        token,
        uid,
        role,
        homeId,
        expiresIn: 86400,
      });
    },
  );
}
