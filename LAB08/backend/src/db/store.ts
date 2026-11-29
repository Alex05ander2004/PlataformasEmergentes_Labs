import { randomUUID } from 'node:crypto';
import type { Database } from './pool.js';
import type {
  AlertPutSchema,
  ConfigurationSchema,
  CreateCommandSchema,
  DevicePatchSchema,
  DevicePutSchema,
  EnergyTelemetrySchema,
  EnvironmentTelemetrySchema,
  EquipmentPatchSchema,
  EventPostSchema,
  NetworkTelemetrySchema,
  NodeHeartbeatSchema,
  UpdateCommandSchema,
} from '../schemas.js';
import type { z } from 'zod';

export class DuplicateCommandError extends Error {
  constructor(message = 'Ya existe una operación pendiente para este equipo. Espera la confirmación.') {
    super(message);
    this.name = 'DuplicateCommandError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export function createHomeStore(db: Database) {
  const { pool } = db;

  async function getConfiguration(homeId: string) {
    const res = await pool.query(
      `SELECT * FROM home_configurations WHERE home_id = $1`,
      [homeId],
    );
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      homeName: r.home_name as string,
      telemetryIntervalMs: Number(r.telemetry_interval_ms),
      commandPollIntervalMs: Number(r.command_poll_interval_ms),
      historyIntervalMs: Number(r.history_interval_ms),
      nodeOfflineTimeoutMs: Number(r.node_offline_timeout_ms),
      latencyWarningMs: Number(r.latency_warning_ms),
      packetLossCriticalPct: Number(r.packet_loss_critical_pct),
      powerWarningW: Number(r.power_warning_w),
      dailyKwhWarning: Number(r.daily_kwh_warning),
      tempMinC: Number(r.temp_min_c),
      tempMaxC: Number(r.temp_max_c),
      humidityMinPct: Number(r.humidity_min_pct),
      humidityMaxPct: Number(r.humidity_max_pct),
    };
  }

  async function upsertConfiguration(homeId: string, data: z.infer<typeof ConfigurationSchema>) {
    const now = Date.now();
    await pool.query(
      `INSERT INTO home_configurations (
         home_id, home_name, telemetry_interval_ms, command_poll_interval_ms,
         history_interval_ms, node_offline_timeout_ms, latency_warning_ms,
         packet_loss_critical_pct, power_warning_w, daily_kwh_warning,
         temp_min_c, temp_max_c, humidity_min_pct, humidity_max_pct, updated_at_ms
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (home_id) DO UPDATE SET
         home_name = EXCLUDED.home_name,
         telemetry_interval_ms = EXCLUDED.telemetry_interval_ms,
         command_poll_interval_ms = EXCLUDED.command_poll_interval_ms,
         history_interval_ms = EXCLUDED.history_interval_ms,
         node_offline_timeout_ms = EXCLUDED.node_offline_timeout_ms,
         latency_warning_ms = EXCLUDED.latency_warning_ms,
         packet_loss_critical_pct = EXCLUDED.packet_loss_critical_pct,
         power_warning_w = EXCLUDED.power_warning_w,
         daily_kwh_warning = EXCLUDED.daily_kwh_warning,
         temp_min_c = EXCLUDED.temp_min_c,
         temp_max_c = EXCLUDED.temp_max_c,
         humidity_min_pct = EXCLUDED.humidity_min_pct,
         humidity_max_pct = EXCLUDED.humidity_max_pct,
         updated_at_ms = EXCLUDED.updated_at_ms`,
      [
        homeId,
        data.homeName,
        data.telemetryIntervalMs,
        data.commandPollIntervalMs,
        data.historyIntervalMs,
        data.nodeOfflineTimeoutMs,
        data.latencyWarningMs,
        data.packetLossCriticalPct,
        data.powerWarningW,
        data.dailyKwhWarning,
        data.tempMinC,
        data.tempMaxC,
        data.humidityMinPct,
        data.humidityMaxPct,
        now,
      ],
    );
    return data;
  }

  async function listNodes(homeId: string) {
    const res = await pool.query(
      `SELECT node_id, online, version, last_heartbeat_at_ms, last_error
       FROM nodes
       WHERE home_id = $1
       ORDER BY node_id ASC`,
      [homeId],
    );
    return res.rows.map((r) => ({
      nodeId: r.node_id as string,
      online: Boolean(r.online),
      version: r.version as string,
      lastHeartbeatAt: Number(r.last_heartbeat_at_ms),
      lastError: (r.last_error as string) ?? '',
    }));
  }

  async function upsertNode(homeId: string, nodeId: 'energy' | 'gateway', data: z.infer<typeof NodeHeartbeatSchema>) {
    const ts = data.lastHeartbeatAt ?? Date.now();
    await pool.query(
      `INSERT INTO nodes (home_id, node_id, online, version, last_heartbeat_at_ms, last_error)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (home_id, node_id) DO UPDATE SET
         online = EXCLUDED.online,
         version = EXCLUDED.version,
         last_heartbeat_at_ms = EXCLUDED.last_heartbeat_at_ms,
         last_error = EXCLUDED.last_error`,
      [homeId, nodeId, data.online, data.version, ts, data.lastError ?? ''],
    );
    return listNodes(homeId);
  }

  async function listDevices(homeId: string) {
    const res = await pool.query(
      `SELECT * FROM devices WHERE home_id = $1 ORDER BY last_seen_at_ms DESC`,
      [homeId],
    );
    return res.rows.map((r) => ({
      id: r.id as string,
      internalId: r.internal_id as string,
      name: r.name as string,
      ip: r.ip as string,
      mac: r.mac as string,
      category: r.category as string,
      recognitionStatus: r.recognition_status as string,
      isOnline: Boolean(r.is_online),
      isNew: Boolean(r.is_new),
      firstSeenAt: Number(r.first_seen_at_ms),
      lastSeenAt: Number(r.last_seen_at_ms),
    }));
  }

  async function upsertDevice(homeId: string, deviceId: string, data: z.infer<typeof DevicePutSchema>) {
    const now = Date.now();
    const firstSeen = data.firstSeenAt ?? now;
    const lastSeen = data.lastSeenAt ?? now;
    await pool.query(
      `INSERT INTO devices (
         home_id, id, internal_id, name, ip, mac, category,
         recognition_status, is_online, is_new, first_seen_at_ms, last_seen_at_ms
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (home_id, id) DO UPDATE SET
         internal_id = EXCLUDED.internal_id,
         name = EXCLUDED.name,
         ip = EXCLUDED.ip,
         mac = EXCLUDED.mac,
         category = EXCLUDED.category,
         recognition_status = EXCLUDED.recognition_status,
         is_online = EXCLUDED.is_online,
         is_new = EXCLUDED.is_new,
         last_seen_at_ms = EXCLUDED.last_seen_at_ms`,
      [
        homeId,
        deviceId,
        data.internalId,
        data.name,
        data.ip,
        data.mac,
        data.category,
        data.recognitionStatus,
        data.isOnline,
        data.isNew,
        firstSeen,
        lastSeen,
      ],
    );
    return listDevices(homeId);
  }

  async function patchDevice(homeId: string, deviceId: string, patch: z.infer<typeof DevicePatchSchema>) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (patch.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(patch.name.trim());
    }
    if (patch.category !== undefined) {
      fields.push(`category = $${idx++}`);
      values.push(patch.category);
    }
    if (patch.recognitionStatus !== undefined) {
      fields.push(`recognition_status = $${idx++}`);
      values.push(patch.recognitionStatus);
    }
    if (patch.isOnline !== undefined) {
      fields.push(`is_online = $${idx++}`);
      values.push(patch.isOnline);
    }
    if (patch.isNew !== undefined) {
      fields.push(`is_new = $${idx++}`);
      values.push(patch.isNew);
    }
    if (patch.lastSeenAt !== undefined) {
      fields.push(`last_seen_at_ms = $${idx++}`);
      values.push(patch.lastSeenAt);
    }

    if (fields.length === 0) {
      return listDevices(homeId);
    }

    values.push(homeId, deviceId);
    const res = await pool.query(
      `UPDATE devices SET ${fields.join(', ')} WHERE home_id = $${idx++} AND id = $${idx}`,
      values,
    );
    if (res.rowCount === 0) {
      throw new NotFoundError(`Dispositivo '${deviceId}' no encontrado.`);
    }
    return listDevices(homeId);
  }

  async function deleteDevice(homeId: string, deviceId: string) {
    await pool.query(`DELETE FROM devices WHERE home_id = $1 AND id = $2`, [homeId, deviceId]);
    return listDevices(homeId);
  }

  async function listEquipment(homeId: string) {
    const res = await pool.query(
      `SELECT * FROM equipment WHERE home_id = $1 ORDER BY name ASC`,
      [homeId],
    );
    return res.rows.map((r) => ({
      id: r.id as string,
      name: r.name as string,
      category: r.category as string,
      confirmedState: r.confirmed_state as string,
      requestedState: r.requested_state as string,
      critical: Boolean(r.critical),
      voltageV: Number(r.voltage_v),
      currentA: Number(r.current_a),
      powerW: Number(r.power_w),
      energyKwh: Number(r.energy_kwh),
      lastCommandId: (r.last_command_id as string) ?? '',
      updatedAt: Number(r.updated_at_ms),
    }));
  }

  async function patchEquipment(homeId: string, equipmentId: string, patch: z.infer<typeof EquipmentPatchSchema>) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (patch.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(patch.name);
    }
    if (patch.category !== undefined) {
      fields.push(`category = $${idx++}`);
      values.push(patch.category);
    }
    if (patch.confirmedState !== undefined) {
      fields.push(`confirmed_state = $${idx++}`);
      values.push(patch.confirmedState);
    }
    if (patch.requestedState !== undefined) {
      fields.push(`requested_state = $${idx++}`);
      values.push(patch.requestedState);
    }
    if (patch.critical !== undefined) {
      fields.push(`critical = $${idx++}`);
      values.push(patch.critical);
    }
    if (patch.voltageV !== undefined) {
      fields.push(`voltage_v = $${idx++}`);
      values.push(patch.voltageV);
    }
    if (patch.currentA !== undefined) {
      fields.push(`current_a = $${idx++}`);
      values.push(patch.currentA);
    }
    if (patch.powerW !== undefined) {
      fields.push(`power_w = $${idx++}`);
      values.push(patch.powerW);
    }
    if (patch.energyKwh !== undefined) {
      fields.push(`energy_kwh = $${idx++}`);
      values.push(patch.energyKwh);
    }
    if (patch.lastCommandId !== undefined) {
      fields.push(`last_command_id = $${idx++}`);
      values.push(patch.lastCommandId);
    }
    fields.push(`updated_at_ms = $${idx++}`);
    values.push(patch.updatedAt ?? Date.now());

    values.push(homeId, equipmentId);
    const res = await pool.query(
      `UPDATE equipment SET ${fields.join(', ')} WHERE home_id = $${idx++} AND id = $${idx}`,
      values,
    );
    if (res.rowCount === 0) {
      throw new NotFoundError(`Equipo '${equipmentId}' no encontrado.`);
    }
    return listEquipment(homeId);
  }

  async function getCurrentTelemetry(homeId: string, type: 'network' | 'energy' | 'environment') {
    const res = await pool.query(
      `SELECT payload FROM telemetry_current WHERE home_id = $1 AND type = $2`,
      [homeId, type],
    );
    if (res.rowCount === 0) return null;
    return res.rows[0].payload as Record<string, unknown>;
  }

  async function setCurrentNetwork(homeId: string, data: z.infer<typeof NetworkTelemetrySchema>) {
    const ts = data.timestamp ?? Date.now();
    const payload = { ...data, timestamp: ts };
    await pool.query(
      `INSERT INTO telemetry_current (home_id, type, payload, timestamp_ms)
       VALUES ($1, 'network', $2::jsonb, $3)
       ON CONFLICT (home_id, type) DO UPDATE SET
         payload = EXCLUDED.payload,
         timestamp_ms = EXCLUDED.timestamp_ms`,
      [homeId, JSON.stringify(payload), ts],
    );
    return payload;
  }

  async function setCurrentEnvironment(homeId: string, data: z.infer<typeof EnvironmentTelemetrySchema>) {
    const ts = data.timestamp ?? Date.now();
    const payload = { ...data, timestamp: ts };
    await pool.query(
      `INSERT INTO telemetry_current (home_id, type, payload, timestamp_ms)
       VALUES ($1, 'environment', $2::jsonb, $3)
       ON CONFLICT (home_id, type) DO UPDATE SET
         payload = EXCLUDED.payload,
         timestamp_ms = EXCLUDED.timestamp_ms`,
      [homeId, JSON.stringify(payload), ts],
    );
    return payload;
  }

  async function setCurrentEnergy(homeId: string, data: z.infer<typeof EnergyTelemetrySchema>) {
    const ts = data.timestamp ?? Date.now();
    const payload = { ...data, timestamp: ts };
    await pool.query(
      `INSERT INTO telemetry_current (home_id, type, payload, timestamp_ms)
       VALUES ($1, 'energy', $2::jsonb, $3)
       ON CONFLICT (home_id, type) DO UPDATE SET
         payload = EXCLUDED.payload,
         timestamp_ms = EXCLUDED.timestamp_ms`,
      [homeId, JSON.stringify(payload), ts],
    );

    // Also sync live electrical metrics onto equipment rows so Control/Equipment stays live
    if (data.perEquipment) {
      for (const [eqId, snap] of Object.entries(data.perEquipment)) {
        await pool.query(
          `UPDATE equipment
           SET voltage_v = $1, current_a = $2, power_w = $3, energy_kwh = $4, updated_at_ms = $5
           WHERE home_id = $6 AND id = $7`,
          [data.voltageV, snap.currentA, snap.powerW, snap.energyKwh, ts, homeId, eqId],
        );
      }
    }

    return payload;
  }

  async function appendTelemetryHistory(
    homeId: string,
    type: 'network' | 'energy' | 'environment',
    payload: Record<string, unknown>,
  ) {
    const ts = typeof payload.timestamp === 'number' ? payload.timestamp : Date.now();
    const full = { ...payload, timestamp: ts };
    const res = await pool.query(
      `INSERT INTO telemetry_history (home_id, type, payload, timestamp_ms)
       VALUES ($1, $2, $3::jsonb, $4)
       RETURNING id`,
      [homeId, type, JSON.stringify(full), ts],
    );
    return { id: String(res.rows[0].id), ...full };
  }

  async function queryTelemetryHistory(
    homeId: string,
    type: 'network' | 'energy' | 'environment',
    startMs: number,
    endMs: number,
    limit: number = 100,
  ) {
    const safeLimit = Math.max(1, Math.min(limit, 500));
    const res = await pool.query(
      `SELECT payload FROM (
         SELECT payload, timestamp_ms
         FROM telemetry_history
         WHERE home_id = $1 AND type = $2 AND timestamp_ms >= $3 AND timestamp_ms <= $4
         ORDER BY timestamp_ms DESC
         LIMIT $5
       ) sub
       ORDER BY timestamp_ms ASC`,
      [homeId, type, startMs, endMs, safeLimit],
    );
    return res.rows.map((r) => r.payload as Record<string, unknown>);
  }

  async function listAlerts(homeId: string) {
    const res = await pool.query(
      `SELECT * FROM alerts WHERE home_id = $1 ORDER BY created_at_ms DESC LIMIT 200`,
      [homeId],
    );
    return res.rows.map((r) => ({
      id: r.id as string,
      type: r.type as string,
      priority: r.priority as string,
      source: r.source as string,
      equipmentId: r.equipment_id as string,
      title: r.title as string,
      description: r.description as string,
      recommendation: r.recommendation as string,
      status: r.status as string,
      createdAt: Number(r.created_at_ms),
      updatedAt: Number(r.updated_at_ms),
    }));
  }

  async function upsertAlert(homeId: string, alertId: string, data: z.infer<typeof AlertPutSchema>) {
    const now = Date.now();
    const createdAt = data.createdAt ?? now;
    const updatedAt = data.updatedAt ?? now;
    await pool.query(
      `INSERT INTO alerts (
         home_id, id, type, priority, source, equipment_id,
         title, description, recommendation, status, created_at_ms, updated_at_ms
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (home_id, id) DO UPDATE SET
         type = EXCLUDED.type,
         priority = EXCLUDED.priority,
         source = EXCLUDED.source,
         equipment_id = EXCLUDED.equipment_id,
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         recommendation = EXCLUDED.recommendation,
         status = EXCLUDED.status,
         updated_at_ms = EXCLUDED.updated_at_ms`,
      [
        homeId,
        alertId,
        data.type,
        data.priority,
        data.source,
        data.equipmentId,
        data.title,
        data.description,
        data.recommendation,
        data.status,
        createdAt,
        updatedAt,
      ],
    );
    return listAlerts(homeId);
  }

  async function updateAlertStatus(homeId: string, alertId: string, status: 'new' | 'reviewed' | 'resolved') {
    const now = Date.now();
    const res = await pool.query(
      `UPDATE alerts SET status = $1, updated_at_ms = $2 WHERE home_id = $3 AND id = $4`,
      [status, now, homeId, alertId],
    );
    if (res.rowCount === 0) {
      throw new NotFoundError(`Alerta '${alertId}' no encontrada.`);
    }
    return listAlerts(homeId);
  }

  async function listCommands(homeId: string, limit: number = 100) {
    const safeLimit = Math.max(1, Math.min(limit, 200));
    const res = await pool.query(
      `SELECT * FROM commands WHERE home_id = $1 ORDER BY created_at_ms DESC LIMIT $2`,
      [homeId, safeLimit],
    );
    return res.rows.map((r) => ({
      id: r.id as string,
      equipmentId: r.equipment_id as string,
      action: r.action as string,
      requestedBy: r.requested_by as string,
      createdAt: Number(r.created_at_ms),
      expiresAt: Number(r.expires_at_ms),
      status: r.status as string,
      executedAt: r.executed_at_ms != null ? Number(r.executed_at_ms) : null,
      reason: (r.reason as string | null) ?? null,
    }));
  }

  /**
   * Atomically reserves `pending_commands(home_id, equipment_id)`, creates the
   * command row, and updates `equipment.requested_state` inside a single SQL transaction.
   */
  async function createCommand(
    homeId: string,
    requestedByUid: string,
    data: z.infer<typeof CreateCommandSchema>,
  ) {
    const now = Date.now();
    const expiresAt = now + data.ttlMs;
    const commandId = `cmd_${now}_${randomUUID().slice(0, 6)}`;
    const requester = data.requestedBy ?? requestedByUid;

    return db.withTransaction(async (client) => {
      // Auto-release expired locks before attempting atomic reservation
      await client.query(
        `DELETE FROM pending_commands
         WHERE home_id = $1 AND equipment_id = $2 AND expires_at_ms < $3`,
        [homeId, data.equipmentId, now],
      );

      const lockRes = await client.query(
        `INSERT INTO pending_commands (home_id, equipment_id, command_id, action, created_at_ms, expires_at_ms)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (home_id, equipment_id) DO NOTHING
         RETURNING command_id`,
        [homeId, data.equipmentId, commandId, data.action, now, expiresAt],
      );

      if (lockRes.rowCount === 0) {
        throw new DuplicateCommandError();
      }

      await client.query(
        `INSERT INTO commands (
           home_id, id, equipment_id, action, requested_by,
           created_at_ms, expires_at_ms, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
        [homeId, commandId, data.equipmentId, data.action, requester, now, expiresAt],
      );

      await client.query(
        `UPDATE equipment SET requested_state = $1, updated_at_ms = $2
         WHERE home_id = $3 AND id = $4`,
        [data.action, now, homeId, data.equipmentId],
      );

      return {
        id: commandId,
        equipmentId: data.equipmentId,
        action: data.action,
        requestedBy: requester,
        createdAt: now,
        expiresAt,
        status: 'pending' as const,
        executedAt: null,
        reason: null,
      };
    });
  }

  async function updateCommand(
    homeId: string,
    commandId: string,
    patch: z.infer<typeof UpdateCommandSchema>,
  ) {
    const executedAt = patch.executedAt ?? Date.now();
    const res = await pool.query(
      `UPDATE commands
       SET status = $1, executed_at_ms = $2, reason = COALESCE($3, reason)
       WHERE home_id = $4 AND id = $5`,
      [patch.status, executedAt, patch.reason ?? null, homeId, commandId],
    );
    if (res.rowCount === 0) {
      throw new NotFoundError(`Comando '${commandId}' no encontrado.`);
    }
    return listCommands(homeId);
  }

  async function getPendingCommand(homeId: string, equipmentId: string) {
    const res = await pool.query(
      `SELECT command_id, action, created_at_ms, expires_at_ms
       FROM pending_commands
       WHERE home_id = $1 AND equipment_id = $2`,
      [homeId, equipmentId],
    );
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      commandId: r.command_id as string,
      action: r.action as string,
      createdAt: Number(r.created_at_ms),
      expiresAt: Number(r.expires_at_ms),
    };
  }

  async function deletePendingCommand(homeId: string, equipmentId: string) {
    await pool.query(
      `DELETE FROM pending_commands WHERE home_id = $1 AND equipment_id = $2`,
      [homeId, equipmentId],
    );
  }

  async function createEvent(homeId: string, data: z.infer<typeof EventPostSchema>) {
    const ts = data.timestamp ?? Date.now();
    const id = `evt_${ts}_${randomUUID().slice(0, 6)}`;
    await pool.query(
      `INSERT INTO events (id, home_id, category, title, description, source, timestamp_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, homeId, data.category, data.title, data.description, data.source, ts],
    );
    return {
      id,
      category: data.category,
      title: data.title,
      description: data.description,
      source: data.source,
      timestamp: ts,
    };
  }

  async function queryEvents(
    homeId: string,
    startMs: number,
    endMs: number,
    category?: string,
    limit: number = 100,
  ) {
    const safeLimit = Math.max(1, Math.min(limit, 500));
    const params: unknown[] = [homeId, startMs, endMs];
    let categoryFilter = '';
    if (category && category.trim().length > 0) {
      params.push(category.trim());
      categoryFilter = `AND category = $${params.length}`;
    }
    params.push(safeLimit);

    const res = await pool.query(
      `SELECT id, category, title, description, source, timestamp_ms
       FROM events
       WHERE home_id = $1 AND timestamp_ms >= $2 AND timestamp_ms <= $3 ${categoryFilter}
       ORDER BY timestamp_ms DESC
       LIMIT $${params.length}`,
      params,
    );

    return res.rows.map((r) => ({
      id: r.id as string,
      category: r.category as string,
      title: r.title as string,
      description: r.description as string,
      source: r.source as string,
      timestamp: Number(r.timestamp_ms),
    }));
  }

  async function getFullSnapshot(homeId: string) {
    const [
      configuration,
      nodes,
      devices,
      equipment,
      network,
      energy,
      environment,
      alerts,
      commands,
    ] = await Promise.all([
      getConfiguration(homeId),
      listNodes(homeId),
      listDevices(homeId),
      listEquipment(homeId),
      getCurrentTelemetry(homeId, 'network'),
      getCurrentTelemetry(homeId, 'energy'),
      getCurrentTelemetry(homeId, 'environment'),
      listAlerts(homeId),
      listCommands(homeId),
    ]);

    return {
      configuration,
      nodes,
      devices,
      equipment,
      telemetry: {
        network,
        energy,
        environment,
      },
      alerts,
      commands,
    };
  }

  return {
    getConfiguration,
    upsertConfiguration,
    listNodes,
    upsertNode,
    listDevices,
    upsertDevice,
    patchDevice,
    deleteDevice,
    listEquipment,
    patchEquipment,
    getCurrentTelemetry,
    setCurrentNetwork,
    setCurrentEnvironment,
    setCurrentEnergy,
    appendTelemetryHistory,
    queryTelemetryHistory,
    listAlerts,
    upsertAlert,
    updateAlertStatus,
    listCommands,
    createCommand,
    updateCommand,
    getPendingCommand,
    deletePendingCommand,
    createEvent,
    queryEvents,
    getFullSnapshot,
  };
}

export type HomeStore = ReturnType<typeof createHomeStore>;
