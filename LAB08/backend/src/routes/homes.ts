import type { FastifyInstance, FastifyReply } from 'fastify';
import { requireAuth, requireRole } from '../auth/rbac.js';
import { DuplicateCommandError, NotFoundError, type HomeStore } from '../db/store.js';
import type { RealtimeHub } from '../realtime/hub.js';
import {
  AlertPutSchema,
  AlertStatusPatchSchema,
  ConfigurationSchema,
  CreateCommandSchema,
  DevicePatchSchema,
  DevicePutSchema,
  EnergyTelemetrySchema,
  EnvironmentTelemetrySchema,
  EquipmentIdSchema,
  EquipmentPatchSchema,
  EventPostSchema,
  NetworkTelemetrySchema,
  NodeHeartbeatSchema,
  UpdateCommandSchema,
} from '../schemas.js';
import { resolveServerTimestamps } from '../utils/timestamps.js';

function handleStoreError(err: unknown, reply: FastifyReply) {
  if (err instanceof DuplicateCommandError) {
    return reply.code(409).send({ error: err.message, code: 'DUPLICATE_COMMAND' });
  }
  if (err instanceof NotFoundError) {
    return reply.code(404).send({ error: err.message });
  }
  throw err;
}

const bearerSecurity = [{ bearerAuth: [] }];

const homeIdParam = {
  type: 'object',
  required: ['homeId'],
  properties: {
    homeId: { type: 'string', example: 'home_demo', description: 'Identificador del hogar' },
  },
};

// Accepts either epoch ms integer or ESP32 Firebase-style { ".sv": "timestamp" }
const serverTimestampField = {
  description: 'Epoch UTC en ms o {".sv": "timestamp"} para que el servidor asigne la hora',
  oneOf: [
    { type: 'integer', example: 1764380000000 },
    {
      type: 'object',
      properties: { '.sv': { type: 'string', enum: ['timestamp'] } },
      required: ['.sv'],
    },
  ],
};

export function registerHomeRoutes(app: FastifyInstance, store: HomeStore, hub: RealtimeHub) {
  const anyMember = [requireAuth, requireRole('admin', 'member', 'node_energy', 'node_gateway')];
  const adminOnly = [requireAuth, requireRole('admin')];
  const adminOrGateway = [requireAuth, requireRole('admin', 'node_gateway')];
  const adminOrEnergy = [requireAuth, requireRole('admin', 'node_energy')];
  const nodeEnergyOnly = [requireAuth, requireRole('node_energy')];
  const nodeGatewayOnly = [requireAuth, requireRole('node_gateway')];
  const nodesOrAdmin = [requireAuth, requireRole('admin', 'node_energy', 'node_gateway')];

  // Full snapshot (useful for initial sync or REST fallback)
  app.get(
    '/api/v1/homes/:homeId/snapshot',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Snapshot'],
        summary: 'Obtener snapshot completo del hogar',
        description: 'Devuelve configuración, nodos, dispositivos, equipos, telemetría actual, alertas y comandos recientes.',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return store.getFullSnapshot(homeId);
    },
  );

  // Configuration
  app.get(
    '/api/v1/homes/:homeId/configuration',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Configuration'],
        summary: 'Obtener configuración y umbrales del hogar',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const cfg = await store.getConfiguration(homeId);
      if (!cfg) return reply.code(404).send({ error: 'Configuración del hogar no encontrada.' });
      return cfg;
    },
  );

  app.put(
    '/api/v1/homes/:homeId/configuration',
    {
      preHandler: adminOnly,
      schema: {
        tags: ['Configuration'],
        summary: 'Actualizar configuración y umbrales (solo admin)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: [
            'homeName',
            'telemetryIntervalMs',
            'commandPollIntervalMs',
            'historyIntervalMs',
            'nodeOfflineTimeoutMs',
            'latencyWarningMs',
            'packetLossCriticalPct',
            'powerWarningW',
            'dailyKwhWarning',
            'tempMinC',
            'tempMaxC',
            'humidityMinPct',
            'humidityMaxPct',
          ],
          properties: {
            homeName: { type: 'string', example: 'Hogar Demo HomeIT' },
            telemetryIntervalMs: { type: 'integer', example: 3000 },
            commandPollIntervalMs: { type: 'integer', example: 2000 },
            historyIntervalMs: { type: 'integer', example: 45000 },
            nodeOfflineTimeoutMs: { type: 'integer', example: 15000 },
            latencyWarningMs: { type: 'number', example: 120.0 },
            packetLossCriticalPct: { type: 'number', example: 5.0 },
            powerWarningW: { type: 'number', example: 1800.0 },
            dailyKwhWarning: { type: 'number', example: 12.0 },
            tempMinC: { type: 'number', example: 15.0 },
            tempMaxC: { type: 'number', example: 30.0 },
            humidityMinPct: { type: 'number', example: 30.0 },
            humidityMaxPct: { type: 'number', example: 75.0 },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = ConfigurationSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Configuración inválida.', details: parsed.error.flatten() });
      }
      const saved = await store.upsertConfiguration(homeId, parsed.data);
      hub.broadcast(homeId, 'configuration', saved);
      return saved;
    },
  );

  // Nodes (heartbeat)
  app.get(
    '/api/v1/homes/:homeId/nodes',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Nodes'],
        summary: 'Listar estado de salud (heartbeat) de los nodos ESP32',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return store.listNodes(homeId);
    },
  );

  app.put(
    '/api/v1/homes/:homeId/nodes/:nodeId',
    {
      preHandler: [requireAuth, requireRole('node_energy', 'node_gateway')],
      schema: {
        tags: ['Nodes'],
        summary: 'Enviar heartbeat de un nodo ESP32 (energy o gateway)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'nodeId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            nodeId: { type: 'string', enum: ['energy', 'gateway'] },
          },
        },
        body: {
          type: 'object',
          required: ['nodeId', 'online', 'version'],
          properties: {
            nodeId: { type: 'string', enum: ['energy', 'gateway'] },
            online: { type: 'boolean', example: true },
            version: { type: 'string', example: '1.0.0' },
            lastHeartbeatAt: serverTimestampField,
            lastError: { type: 'string', example: '' },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, nodeId } = req.params as { homeId: string; nodeId: string };
      if (
        (nodeId === 'energy' && req.user.role !== 'node_energy') ||
        (nodeId === 'gateway' && req.user.role !== 'node_gateway') ||
        (nodeId !== 'energy' && nodeId !== 'gateway')
      ) {
        return reply.code(403).send({ error: 'El nodo solo puede actualizar su propio heartbeat.' });
      }
      const body = resolveServerTimestamps(req.body);
      const parsed = NodeHeartbeatSchema.safeParse(body);
      if (!parsed.success || parsed.data.nodeId !== nodeId) {
        return reply.code(400).send({ error: 'Payload de heartbeat inválido.' });
      }
      const nodes = await store.upsertNode(homeId, nodeId, parsed.data);
      hub.broadcast(homeId, 'nodes', nodes);
      return { ok: true, nodeId };
    },
  );

  // Devices
  app.get(
    '/api/v1/homes/:homeId/devices',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Devices'],
        summary: 'Listar inventario de dispositivos de red',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return store.listDevices(homeId);
    },
  );

  app.put(
    '/api/v1/homes/:homeId/devices/:deviceId',
    {
      preHandler: adminOrGateway,
      schema: {
        tags: ['Devices'],
        summary: 'Crear o reemplazar un dispositivo (admin o node_gateway)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'deviceId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            deviceId: { type: 'string', example: 'dev_router_01' },
          },
        },
        body: {
          type: 'object',
          required: ['internalId', 'name', 'ip', 'mac', 'category', 'recognitionStatus', 'isOnline'],
          properties: {
            id: { type: 'string', example: 'dev_router_01' },
            internalId: { type: 'string', example: 'INT-001' },
            name: { type: 'string', example: 'Router Principal' },
            ip: { type: 'string', example: '192.168.1.1' },
            mac: { type: 'string', example: 'AA:BB:CC:11:22:01' },
            category: {
              type: 'string',
              enum: ['celular', 'computadora', 'laptop', 'televisor', 'consola', 'router', 'otros'],
            },
            recognitionStatus: { type: 'string', enum: ['known', 'unknown'] },
            isOnline: { type: 'boolean', example: true },
            isNew: { type: 'boolean', example: false },
            firstSeenAt: serverTimestampField,
            lastSeenAt: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, deviceId } = req.params as { homeId: string; deviceId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = DevicePutSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Datos de dispositivo inválidos.', details: parsed.error.flatten() });
      }
      const devices = await store.upsertDevice(homeId, deviceId, parsed.data);
      hub.broadcast(homeId, 'devices', devices);
      return { ok: true, id: deviceId };
    },
  );

  app.patch(
    '/api/v1/homes/:homeId/devices/:deviceId',
    {
      preHandler: adminOrGateway,
      schema: {
        tags: ['Devices'],
        summary: 'Clasificar o actualizar parcialmente un dispositivo (admin o node_gateway)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'deviceId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            deviceId: { type: 'string', example: 'dev_unknown_99' },
          },
        },
        body: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Laptop Invitado' },
            category: {
              type: 'string',
              enum: ['celular', 'computadora', 'laptop', 'televisor', 'consola', 'router', 'otros'],
            },
            recognitionStatus: { type: 'string', enum: ['known', 'unknown'] },
            isOnline: { type: 'boolean' },
            isNew: { type: 'boolean', example: false },
            lastSeenAt: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, deviceId } = req.params as { homeId: string; deviceId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = DevicePatchSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Actualización de dispositivo inválida.', details: parsed.error.flatten() });
      }
      try {
        const devices = await store.patchDevice(homeId, deviceId, parsed.data);
        hub.broadcast(homeId, 'devices', devices);
        return { ok: true, id: deviceId };
      } catch (err) {
        return handleStoreError(err, reply);
      }
    },
  );

  app.delete(
    '/api/v1/homes/:homeId/devices/:deviceId',
    {
      preHandler: adminOrGateway,
      schema: {
        tags: ['Devices'],
        summary: 'Eliminar un dispositivo del inventario (admin o node_gateway)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'deviceId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            deviceId: { type: 'string', example: 'dev_unknown_99' },
          },
        },
      },
    },
    async (req) => {
      const { homeId, deviceId } = req.params as { homeId: string; deviceId: string };
      const devices = await store.deleteDevice(homeId, deviceId);
      hub.broadcast(homeId, 'devices', devices);
      return { ok: true };
    },
  );

  // Equipment
  app.get(
    '/api/v1/homes/:homeId/equipment',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Equipment'],
        summary: 'Listar equipos eléctricos controlables y su estado confirmado',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return store.listEquipment(homeId);
    },
  );

  app.patch(
    '/api/v1/homes/:homeId/equipment/:equipmentId',
    {
      preHandler: adminOrEnergy,
      schema: {
        tags: ['Equipment'],
        summary: 'Actualizar estado confirmado o metadatos de un equipo (admin o node_energy)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'equipmentId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            equipmentId: { type: 'string', enum: ['router', 'computer', 'tv', 'fridge'] },
          },
        },
        body: {
          type: 'object',
          properties: {
            confirmedState: { type: 'string', enum: ['on', 'off', 'unknown'] },
            requestedState: { type: 'string', enum: ['on', 'off', 'unknown'] },
            lastCommandId: { type: 'string', example: 'cmd_1764380012345_a1b2c3' },
            updatedAt: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, equipmentId } = req.params as { homeId: string; equipmentId: string };
      const idCheck = EquipmentIdSchema.safeParse(equipmentId);
      if (!idCheck.success) {
        return reply.code(400).send({ error: 'Equipo inválido.' });
      }
      const body = resolveServerTimestamps(req.body);
      const parsed = EquipmentPatchSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Actualización de equipo inválida.', details: parsed.error.flatten() });
      }
      try {
        const list = await store.patchEquipment(homeId, equipmentId, parsed.data);
        hub.broadcast(homeId, 'equipment', list);
        return { ok: true, id: equipmentId };
      } catch (err) {
        return handleStoreError(err, reply);
      }
    },
  );

  // Telemetry - Current
  app.get(
    '/api/v1/homes/:homeId/telemetry/current/network',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Telemetry'],
        summary: 'Obtener telemetría actual de red',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return (await store.getCurrentTelemetry(homeId, 'network')) ?? null;
    },
  );

  app.put(
    '/api/v1/homes/:homeId/telemetry/current/network',
    {
      preHandler: nodeGatewayOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Publicar telemetría actual de red (solo node_gateway)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['latencyMs', 'packetLossPct', 'quality'],
          properties: {
            latencyMs: { type: 'number', example: 28.5 },
            packetLossPct: { type: 'number', example: 0.4 },
            quality: { type: 'string', enum: ['good', 'fair', 'poor', 'disconnected'] },
            knownDevicesCount: { type: 'integer', example: 4 },
            unknownDevicesCount: { type: 'integer', example: 0 },
            simulated: { type: 'boolean', example: true },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = NetworkTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Telemetría de red inválida.', details: parsed.error.flatten() });
      }
      const saved = await store.setCurrentNetwork(homeId, parsed.data);
      hub.broadcast(homeId, 'telemetry.network', saved);
      return saved;
    },
  );

  app.get(
    '/api/v1/homes/:homeId/telemetry/current/environment',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Telemetry'],
        summary: 'Obtener telemetría actual ambiental (DHT22)',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return (await store.getCurrentTelemetry(homeId, 'environment')) ?? null;
    },
  );

  app.put(
    '/api/v1/homes/:homeId/telemetry/current/environment',
    {
      preHandler: nodeGatewayOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Publicar telemetría actual ambiental (solo node_gateway)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['temperatureC', 'humidityPct', 'status'],
          properties: {
            temperatureC: { type: 'number', example: 23.4 },
            humidityPct: { type: 'number', example: 52.0 },
            status: { type: 'string', enum: ['normal', 'abnormal'] },
            simulated: { type: 'boolean', example: true },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = EnvironmentTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Telemetría ambiental inválida.', details: parsed.error.flatten() });
      }
      const saved = await store.setCurrentEnvironment(homeId, parsed.data);
      hub.broadcast(homeId, 'telemetry.environment', saved);
      return saved;
    },
  );

  app.get(
    '/api/v1/homes/:homeId/telemetry/current/energy',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Telemetry'],
        summary: 'Obtener telemetría energética actual (V, A, W, kWh y detalle por equipo)',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return (await store.getCurrentTelemetry(homeId, 'energy')) ?? null;
    },
  );

  // Dedicated helper endpoint used by ESP32 energy_node to recover accumulated kWh on reboot
  app.get(
    '/api/v1/homes/:homeId/telemetry/current/energy/perEquipment',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Telemetry'],
        summary: 'Recuperar kWh acumulados por equipo (usado por energy_node al reiniciar)',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      const current = await store.getCurrentTelemetry(homeId, 'energy');
      if (current && typeof current.perEquipment === 'object' && current.perEquipment !== null) {
        return current.perEquipment;
      }
      return {};
    },
  );

  app.put(
    '/api/v1/homes/:homeId/telemetry/current/energy',
    {
      preHandler: nodeEnergyOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Publicar telemetría energética actual (solo node_energy)',
        description: 'Actualiza `telemetry_current`, sincroniza las métricas eléctricas en `equipment` y emite por WebSocket.',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['voltageV', 'totalCurrentA', 'totalPowerW', 'totalEnergyKwh'],
          properties: {
            voltageV: { type: 'number', example: 220.2 },
            totalCurrentA: { type: 'number', example: 1.85 },
            totalPowerW: { type: 'number', example: 407.37 },
            totalEnergyKwh: { type: 'number', example: 2.451 },
            powerOutage: { type: 'boolean', example: false },
            simulated: { type: 'boolean', example: true },
            timestamp: serverTimestampField,
            perEquipment: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  currentA: { type: 'number' },
                  powerW: { type: 'number' },
                  energyKwh: { type: 'number' },
                  relayOn: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = EnergyTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Telemetría energética inválida.', details: parsed.error.flatten() });
      }
      const saved = await store.setCurrentEnergy(homeId, parsed.data);
      hub.broadcast(homeId, 'telemetry.energy', saved);
      const equipmentList = await store.listEquipment(homeId);
      hub.broadcast(homeId, 'equipment', equipmentList);
      return saved;
    },
  );

  // Telemetry - History
  app.post(
    '/api/v1/homes/:homeId/telemetry/history/network',
    {
      preHandler: nodeGatewayOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Registrar muestra histórica de red (solo node_gateway)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['latencyMs', 'packetLossPct', 'quality'],
          properties: {
            latencyMs: { type: 'number', example: 28.5 },
            packetLossPct: { type: 'number', example: 0.4 },
            quality: { type: 'string', enum: ['good', 'fair', 'poor', 'disconnected'] },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = NetworkTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Historial de red inválido.', details: parsed.error.flatten() });
      }
      return store.appendTelemetryHistory(homeId, 'network', parsed.data);
    },
  );

  app.post(
    '/api/v1/homes/:homeId/telemetry/history/environment',
    {
      preHandler: nodeGatewayOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Registrar muestra histórica ambiental (solo node_gateway)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['temperatureC', 'humidityPct', 'status'],
          properties: {
            temperatureC: { type: 'number', example: 23.4 },
            humidityPct: { type: 'number', example: 52.0 },
            status: { type: 'string', enum: ['normal', 'abnormal'] },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = EnvironmentTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Historial ambiental inválido.', details: parsed.error.flatten() });
      }
      return store.appendTelemetryHistory(homeId, 'environment', parsed.data);
    },
  );

  app.post(
    '/api/v1/homes/:homeId/telemetry/history/energy',
    {
      preHandler: nodeEnergyOnly,
      schema: {
        tags: ['Telemetry'],
        summary: 'Registrar muestra histórica energética (solo node_energy)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['voltageV', 'totalCurrentA', 'totalPowerW', 'totalEnergyKwh'],
          properties: {
            voltageV: { type: 'number', example: 220.2 },
            totalCurrentA: { type: 'number', example: 1.85 },
            totalPowerW: { type: 'number', example: 407.37 },
            totalEnergyKwh: { type: 'number', example: 2.451 },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = EnergyTelemetrySchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Historial energético inválido.', details: parsed.error.flatten() });
      }
      return store.appendTelemetryHistory(homeId, 'energy', parsed.data);
    },
  );

  app.get(
    '/api/v1/homes/:homeId/telemetry/history/:type',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Telemetry'],
        summary: 'Consultar historial de telemetría por rango de fechas',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'type'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            type: { type: 'string', enum: ['network', 'energy', 'environment'] },
          },
        },
        querystring: {
          type: 'object',
          properties: {
            startMs: { type: 'integer', description: 'Inicio UTC en ms', example: 0 },
            endMs: { type: 'integer', description: 'Fin UTC en ms' },
            limit: { type: 'integer', default: 100, maximum: 500 },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, type } = req.params as { homeId: string; type: string };
      if (type !== 'network' && type !== 'energy' && type !== 'environment') {
        return reply.code(400).send({ error: 'Tipo de historial inválido.' });
      }
      const q = req.query as { startMs?: string; endMs?: string; limit?: string };
      const now = Date.now();
      const startMs = q.startMs ? Number(q.startMs) : 0;
      const endMs = q.endMs ? Number(q.endMs) : now;
      const limit = q.limit ? Number(q.limit) : 100;
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || !Number.isFinite(limit)) {
        return reply.code(400).send({ error: 'Parámetros de rango inválidos.' });
      }
      return store.queryTelemetryHistory(homeId, type, startMs, endMs, limit);
    },
  );

  // Alerts
  app.get(
    '/api/v1/homes/:homeId/alerts',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Alerts'],
        summary: 'Listar alertas activas e históricas del hogar',
        security: bearerSecurity,
        params: homeIdParam,
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      return store.listAlerts(homeId);
    },
  );

  app.put(
    '/api/v1/homes/:homeId/alerts/:alertId',
    {
      preHandler: [requireAuth, requireRole('node_energy', 'node_gateway')],
      schema: {
        tags: ['Alerts'],
        summary: 'Publicar o actualizar una alerta por episodio (nodos ESP32)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'alertId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            alertId: { type: 'string', example: 'ep_high_latency' },
          },
        },
        body: {
          type: 'object',
          required: ['type', 'priority', 'source', 'description'],
          properties: {
            id: { type: 'string', example: 'ep_high_latency' },
            type: { type: 'string', example: 'network_slow' },
            priority: { type: 'string', enum: ['info', 'warning', 'critical'] },
            source: { type: 'string', example: 'gateway' },
            equipmentId: { type: 'string', example: 'router' },
            title: { type: 'string', example: 'Conexión a Internet lenta' },
            description: { type: 'string', example: 'Latencia simulada de 185 ms.' },
            recommendation: { type: 'string', example: 'Reinicia el router durante 30 segundos.' },
            status: { type: 'string', enum: ['new', 'reviewed', 'resolved'], default: 'new' },
            createdAt: serverTimestampField,
            updatedAt: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, alertId } = req.params as { homeId: string; alertId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = AlertPutSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Alerta inválida.', details: parsed.error.flatten() });
      }
      const alerts = await store.upsertAlert(homeId, alertId, parsed.data);
      hub.broadcast(homeId, 'alerts', alerts);
      return { ok: true, id: alertId };
    },
  );

  app.patch(
    '/api/v1/homes/:homeId/alerts/:alertId',
    {
      preHandler: adminOnly,
      schema: {
        tags: ['Alerts'],
        summary: 'Marcar alerta como revisada o resuelta (solo admin)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'alertId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            alertId: { type: 'string', example: 'ep_high_latency' },
          },
        },
        body: {
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['new', 'reviewed', 'resolved'] },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, alertId } = req.params as { homeId: string; alertId: string };
      const parsed = AlertStatusPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Estado de alerta inválido.' });
      }
      try {
        const alerts = await store.updateAlertStatus(homeId, alertId, parsed.data.status);
        hub.broadcast(homeId, 'alerts', alerts);
        return { ok: true, id: alertId };
      } catch (err) {
        return handleStoreError(err, reply);
      }
    },
  );

  // Commands & atomic pendingCommands
  app.get(
    '/api/v1/homes/:homeId/commands',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Commands'],
        summary: 'Listar historial reciente de comandos de relés',
        security: bearerSecurity,
        params: homeIdParam,
        querystring: {
          type: 'object',
          properties: {
            limit: { type: 'integer', default: 100, maximum: 200 },
          },
        },
      },
    },
    async (req) => {
      const { homeId } = req.params as { homeId: string };
      const q = req.query as { limit?: string };
      const limit = q.limit ? Number(q.limit) : 100;
      return store.listCommands(homeId, Number.isFinite(limit) ? limit : 100);
    },
  );

  app.post(
    '/api/v1/homes/:homeId/commands',
    {
      preHandler: adminOnly,
      schema: {
        tags: ['Commands'],
        summary: 'Enviar comando on/off a un equipo con bloqueo atómico (solo admin)',
        description:
          'Reserva atómicamente `pending_commands(home_id, equipment_id)` en PostgreSQL. Devuelve `409 Conflict` si ya existe un comando pendiente para ese equipo.',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['equipmentId', 'action'],
          properties: {
            equipmentId: { type: 'string', enum: ['router', 'computer', 'tv', 'fridge'] },
            action: { type: 'string', enum: ['on', 'off'] },
            requestedBy: { type: 'string', example: 'uid_app_demo' },
            ttlMs: { type: 'integer', default: 30000, minimum: 5000, maximum: 300000 },
          },
        },
        response: {
          201: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              equipmentId: { type: 'string' },
              action: { type: 'string' },
              requestedBy: { type: 'string' },
              createdAt: { type: 'integer' },
              expiresAt: { type: 'integer' },
              status: { type: 'string', example: 'pending' },
            },
          },
          400: {
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
          409: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              code: { type: 'string', example: 'DUPLICATE_COMMAND' },
            },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const parsed = CreateCommandSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Comando inválido.', details: parsed.error.flatten() });
      }
      try {
        const command = await store.createCommand(homeId, req.user.uid, parsed.data);
        const [commands, equipment] = await Promise.all([
          store.listCommands(homeId),
          store.listEquipment(homeId),
        ]);
        hub.broadcast(homeId, 'commands', commands);
        hub.broadcast(homeId, 'equipment', equipment);
        return reply.code(201).send(command);
      } catch (err) {
        return handleStoreError(err, reply);
      }
    },
  );

  app.patch(
    '/api/v1/homes/:homeId/commands/:commandId',
    {
      preHandler: nodeEnergyOnly,
      schema: {
        tags: ['Commands'],
        summary: 'Confirmar resultado de un comando (solo node_energy)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'commandId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            commandId: { type: 'string', example: 'cmd_1764380012345_a1b2c3' },
          },
        },
        body: {
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['pending', 'executed', 'rejected', 'expired'] },
            executedAt: serverTimestampField,
            reason: { type: 'string', nullable: true, example: 'ok' },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, commandId } = req.params as { homeId: string; commandId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = UpdateCommandSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Actualización de comando inválida.', details: parsed.error.flatten() });
      }
      try {
        const commands = await store.updateCommand(homeId, commandId, parsed.data);
        hub.broadcast(homeId, 'commands', commands);
        return { ok: true, id: commandId };
      } catch (err) {
        return handleStoreError(err, reply);
      }
    },
  );

  app.get(
    '/api/v1/homes/:homeId/pendingCommands/:equipmentId',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Commands'],
        summary: 'Consultar si existe un comando pendiente para un equipo (polling energy_node)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'equipmentId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            equipmentId: { type: 'string', enum: ['router', 'computer', 'tv', 'fridge'] },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, equipmentId } = req.params as { homeId: string; equipmentId: string };
      const idCheck = EquipmentIdSchema.safeParse(equipmentId);
      if (!idCheck.success) {
        return reply.code(400).send({ error: 'Equipo inválido.' });
      }
      const pending = await store.getPendingCommand(homeId, equipmentId);
      return pending; // null serializes as JSON null, matching ESP32 pendingDoc.isNull()
    },
  );

  app.delete(
    '/api/v1/homes/:homeId/pendingCommands/:equipmentId',
    {
      preHandler: nodeEnergyOnly,
      schema: {
        tags: ['Commands'],
        summary: 'Liberar reserva de comando pendiente tras ejecutarlo (solo node_energy)',
        security: bearerSecurity,
        params: {
          type: 'object',
          required: ['homeId', 'equipmentId'],
          properties: {
            homeId: { type: 'string', example: 'home_demo' },
            equipmentId: { type: 'string', enum: ['router', 'computer', 'tv', 'fridge'] },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId, equipmentId } = req.params as { homeId: string; equipmentId: string };
      const idCheck = EquipmentIdSchema.safeParse(equipmentId);
      if (!idCheck.success) {
        return reply.code(400).send({ error: 'Equipo inválido.' });
      }
      await store.deletePendingCommand(homeId, equipmentId);
      return { ok: true };
    },
  );

  // Events
  app.get(
    '/api/v1/homes/:homeId/events',
    {
      preHandler: anyMember,
      schema: {
        tags: ['Events'],
        summary: 'Consultar historial de eventos del sistema',
        security: bearerSecurity,
        params: homeIdParam,
        querystring: {
          type: 'object',
          properties: {
            startMs: { type: 'integer', example: 0 },
            endMs: { type: 'integer' },
            category: {
              type: 'string',
              enum: ['device', 'network', 'energy', 'control', 'environment', 'power', 'system'],
            },
            limit: { type: 'integer', default: 100, maximum: 500 },
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const q = req.query as { startMs?: string; endMs?: string; category?: string; limit?: string };
      const now = Date.now();
      const startMs = q.startMs ? Number(q.startMs) : 0;
      const endMs = q.endMs ? Number(q.endMs) : now;
      const limit = q.limit ? Number(q.limit) : 100;
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || !Number.isFinite(limit)) {
        return reply.code(400).send({ error: 'Parámetros de rango inválidos.' });
      }
      return store.queryEvents(homeId, startMs, endMs, q.category, limit);
    },
  );

  app.post(
    '/api/v1/homes/:homeId/events',
    {
      preHandler: nodesOrAdmin,
      schema: {
        tags: ['Events'],
        summary: 'Registrar un nuevo evento en la bitácora (admin o nodos ESP32)',
        security: bearerSecurity,
        params: homeIdParam,
        body: {
          type: 'object',
          required: ['category', 'title', 'description', 'source'],
          properties: {
            category: { type: 'string', example: 'power' },
            title: { type: 'string', example: 'Suministro eléctrico restablecido' },
            description: { type: 'string', example: 'Voltaje recuperado a 220.1 V; relés restaurados.' },
            source: { type: 'string', example: 'energy' },
            timestamp: serverTimestampField,
          },
        },
      },
    },
    async (req, reply) => {
      const { homeId } = req.params as { homeId: string };
      const body = resolveServerTimestamps(req.body);
      const parsed = EventPostSchema.safeParse(body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Evento inválido.', details: parsed.error.flatten() });
      }
      const created = await store.createEvent(homeId, parsed.data);
      return reply.code(201).send(created);
    },
  );
}
