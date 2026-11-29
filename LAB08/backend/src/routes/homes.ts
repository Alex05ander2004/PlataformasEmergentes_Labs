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

export function registerHomeRoutes(app: FastifyInstance, store: HomeStore, hub: RealtimeHub) {
  const anyMember = [requireAuth, requireRole('admin', 'member', 'node_energy', 'node_gateway')];
  const adminOnly = [requireAuth, requireRole('admin')];
  const adminOrGateway = [requireAuth, requireRole('admin', 'node_gateway')];
  const adminOrEnergy = [requireAuth, requireRole('admin', 'node_energy')];
  const nodeEnergyOnly = [requireAuth, requireRole('node_energy')];
  const nodeGatewayOnly = [requireAuth, requireRole('node_gateway')];
  const nodesOrAdmin = [requireAuth, requireRole('admin', 'node_energy', 'node_gateway')];

  // Full snapshot (useful for initial sync or REST fallback)
  app.get('/api/v1/homes/:homeId/snapshot', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return store.getFullSnapshot(homeId);
  });

  // Configuration
  app.get('/api/v1/homes/:homeId/configuration', { preHandler: anyMember }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const cfg = await store.getConfiguration(homeId);
    if (!cfg) return reply.code(404).send({ error: 'Configuración del hogar no encontrada.' });
    return cfg;
  });

  app.put('/api/v1/homes/:homeId/configuration', { preHandler: adminOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = ConfigurationSchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Configuración inválida.', details: parsed.error.flatten() });
    }
    const saved = await store.upsertConfiguration(homeId, parsed.data);
    hub.broadcast(homeId, 'configuration', saved);
    return saved;
  });

  // Nodes (heartbeat)
  app.get('/api/v1/homes/:homeId/nodes', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return store.listNodes(homeId);
  });

  app.put(
    '/api/v1/homes/:homeId/nodes/:nodeId',
    { preHandler: [requireAuth, requireRole('node_energy', 'node_gateway')] },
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
  app.get('/api/v1/homes/:homeId/devices', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return store.listDevices(homeId);
  });

  app.put('/api/v1/homes/:homeId/devices/:deviceId', { preHandler: adminOrGateway }, async (req, reply) => {
    const { homeId, deviceId } = req.params as { homeId: string; deviceId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = DevicePutSchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Datos de dispositivo inválidos.', details: parsed.error.flatten() });
    }
    const devices = await store.upsertDevice(homeId, deviceId, parsed.data);
    hub.broadcast(homeId, 'devices', devices);
    return { ok: true, id: deviceId };
  });

  app.patch('/api/v1/homes/:homeId/devices/:deviceId', { preHandler: adminOrGateway }, async (req, reply) => {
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
  });

  app.delete('/api/v1/homes/:homeId/devices/:deviceId', { preHandler: adminOrGateway }, async (req) => {
    const { homeId, deviceId } = req.params as { homeId: string; deviceId: string };
    const devices = await store.deleteDevice(homeId, deviceId);
    hub.broadcast(homeId, 'devices', devices);
    return { ok: true };
  });

  // Equipment
  app.get('/api/v1/homes/:homeId/equipment', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return store.listEquipment(homeId);
  });

  app.patch('/api/v1/homes/:homeId/equipment/:equipmentId', { preHandler: adminOrEnergy }, async (req, reply) => {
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
  });

  // Telemetry - Current
  app.get('/api/v1/homes/:homeId/telemetry/current/network', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return (await store.getCurrentTelemetry(homeId, 'network')) ?? null;
  });

  app.put('/api/v1/homes/:homeId/telemetry/current/network', { preHandler: nodeGatewayOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = NetworkTelemetrySchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Telemetría de red inválida.', details: parsed.error.flatten() });
    }
    const saved = await store.setCurrentNetwork(homeId, parsed.data);
    hub.broadcast(homeId, 'telemetry.network', saved);
    return saved;
  });

  app.get('/api/v1/homes/:homeId/telemetry/current/environment', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return (await store.getCurrentTelemetry(homeId, 'environment')) ?? null;
  });

  app.put('/api/v1/homes/:homeId/telemetry/current/environment', { preHandler: nodeGatewayOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = EnvironmentTelemetrySchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Telemetría ambiental inválida.', details: parsed.error.flatten() });
    }
    const saved = await store.setCurrentEnvironment(homeId, parsed.data);
    hub.broadcast(homeId, 'telemetry.environment', saved);
    return saved;
  });

  app.get('/api/v1/homes/:homeId/telemetry/current/energy', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return (await store.getCurrentTelemetry(homeId, 'energy')) ?? null;
  });

  // Dedicated helper endpoint used by ESP32 energy_node to recover accumulated kWh on reboot
  app.get('/api/v1/homes/:homeId/telemetry/current/energy/perEquipment', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    const current = await store.getCurrentTelemetry(homeId, 'energy');
    if (current && typeof current.perEquipment === 'object' && current.perEquipment !== null) {
      return current.perEquipment;
    }
    return {};
  });

  app.put('/api/v1/homes/:homeId/telemetry/current/energy', { preHandler: nodeEnergyOnly }, async (req, reply) => {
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
  });

  // Telemetry - History
  app.post('/api/v1/homes/:homeId/telemetry/history/network', { preHandler: nodeGatewayOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = NetworkTelemetrySchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Historial de red inválido.', details: parsed.error.flatten() });
    }
    return store.appendTelemetryHistory(homeId, 'network', parsed.data);
  });

  app.post('/api/v1/homes/:homeId/telemetry/history/environment', { preHandler: nodeGatewayOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = EnvironmentTelemetrySchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Historial ambiental inválido.', details: parsed.error.flatten() });
    }
    return store.appendTelemetryHistory(homeId, 'environment', parsed.data);
  });

  app.post('/api/v1/homes/:homeId/telemetry/history/energy', { preHandler: nodeEnergyOnly }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = EnergyTelemetrySchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Historial energético inválido.', details: parsed.error.flatten() });
    }
    return store.appendTelemetryHistory(homeId, 'energy', parsed.data);
  });

  app.get('/api/v1/homes/:homeId/telemetry/history/:type', { preHandler: anyMember }, async (req, reply) => {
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
  });

  // Alerts
  app.get('/api/v1/homes/:homeId/alerts', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    return store.listAlerts(homeId);
  });

  app.put(
    '/api/v1/homes/:homeId/alerts/:alertId',
    { preHandler: [requireAuth, requireRole('node_energy', 'node_gateway')] },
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

  app.patch('/api/v1/homes/:homeId/alerts/:alertId', { preHandler: adminOnly }, async (req, reply) => {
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
  });

  // Commands & atomic pendingCommands
  app.get('/api/v1/homes/:homeId/commands', { preHandler: anyMember }, async (req) => {
    const { homeId } = req.params as { homeId: string };
    const q = req.query as { limit?: string };
    const limit = q.limit ? Number(q.limit) : 100;
    return store.listCommands(homeId, Number.isFinite(limit) ? limit : 100);
  });

  app.post('/api/v1/homes/:homeId/commands', { preHandler: adminOnly }, async (req, reply) => {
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
  });

  app.patch('/api/v1/homes/:homeId/commands/:commandId', { preHandler: nodeEnergyOnly }, async (req, reply) => {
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
  });

  app.get('/api/v1/homes/:homeId/pendingCommands/:equipmentId', { preHandler: anyMember }, async (req, reply) => {
    const { homeId, equipmentId } = req.params as { homeId: string; equipmentId: string };
    const idCheck = EquipmentIdSchema.safeParse(equipmentId);
    if (!idCheck.success) {
      return reply.code(400).send({ error: 'Equipo inválido.' });
    }
    const pending = await store.getPendingCommand(homeId, equipmentId);
    return pending; // null serializes as JSON null, matching ESP32 pendingDoc.isNull()
  });

  app.delete('/api/v1/homes/:homeId/pendingCommands/:equipmentId', { preHandler: nodeEnergyOnly }, async (req, reply) => {
    const { homeId, equipmentId } = req.params as { homeId: string; equipmentId: string };
    const idCheck = EquipmentIdSchema.safeParse(equipmentId);
    if (!idCheck.success) {
      return reply.code(400).send({ error: 'Equipo inválido.' });
    }
    await store.deletePendingCommand(homeId, equipmentId);
    return { ok: true };
  });

  // Events
  app.get('/api/v1/homes/:homeId/events', { preHandler: anyMember }, async (req, reply) => {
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
  });

  app.post('/api/v1/homes/:homeId/events', { preHandler: nodesOrAdmin }, async (req, reply) => {
    const { homeId } = req.params as { homeId: string };
    const body = resolveServerTimestamps(req.body);
    const parsed = EventPostSchema.safeParse(body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Evento inválido.', details: parsed.error.flatten() });
    }
    const created = await store.createEvent(homeId, parsed.data);
    return reply.code(201).send(created);
  });
}
