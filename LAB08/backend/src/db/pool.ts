import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { Pool, type PoolClient } from 'pg';
import type { AppConfig } from '../config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface Database {
  pool: Pool;
  initAndSeed(): Promise<void>;
  pruneHistory(limit: number): Promise<void>;
  withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function createDatabase(config: AppConfig): Database {
  const pool = new Pool({
    connectionString: config.databaseUrl,
    max: 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function initAndSeed(): Promise<void> {
    const schemaPath = join(__dirname, 'schema.sql');
    const sql = readFileSync(schemaPath, 'utf-8');
    await pool.query(sql);

    const now = Date.now();
    const homeId = config.defaultHomeId;

    await pool.query(
      `INSERT INTO homes (id, created_at_ms)
       VALUES ($1, $2)
       ON CONFLICT (id) DO NOTHING`,
      [homeId, now],
    );

    await pool.query(
      `INSERT INTO home_configurations (
         home_id, home_name, telemetry_interval_ms, command_poll_interval_ms,
         history_interval_ms, node_offline_timeout_ms, latency_warning_ms,
         packet_loss_critical_pct, power_warning_w, daily_kwh_warning,
         temp_min_c, temp_max_c, humidity_min_pct, humidity_max_pct, updated_at_ms
       ) VALUES ($1, $2, 3000, 2000, 45000, 15000, 120.0, 5.0, 1800.0, 12.0, 15.0, 30.0, 30.0, 75.0, $3)
       ON CONFLICT (home_id) DO NOTHING`,
      [homeId, 'Hogar Demo HomeIT', now],
    );

    const defaultDevices = [
      ['dev_router_01', 'INT-001', 'Router Doméstico', '192.168.1.1', 'AA:BB:CC:11:22:01', 'router'],
      ['dev_pc_01', 'INT-002', 'Computadora Sala', '192.168.1.10', 'AA:BB:CC:11:22:02', 'computadora'],
      ['dev_tv_01', 'INT-003', 'Televisor Smart', '192.168.1.15', 'AA:BB:CC:11:22:03', 'televisor'],
      ['dev_phone_01', 'INT-004', 'Celular Familia', '192.168.1.22', 'AA:BB:CC:11:22:04', 'celular'],
    ] as const;

    for (const [id, internalId, name, ip, mac, category] of defaultDevices) {
      await pool.query(
        `INSERT INTO devices (
           home_id, id, internal_id, name, ip, mac, category,
           recognition_status, is_online, is_new, first_seen_at_ms, last_seen_at_ms
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'known', true, false, $8, $8)
         ON CONFLICT (home_id, id) DO NOTHING`,
        [homeId, id, internalId, name, ip, mac, category, now],
      );
    }

    const defaultEquipment = [
      ['router', 'Router Wi-Fi', 'router', true, 220.0, 0.12, 26.4, 0.15],
      ['computer', 'Computadora', 'computadora', false, 220.0, 0.65, 143.0, 0.50],
      ['tv', 'Televisor', 'televisor', false, 220.0, 0.35, 77.0, 0.30],
      ['fridge', 'Refrigeradora', 'otros', true, 220.0, 0.70, 154.0, 0.90],
    ] as const;

    for (const [id, name, category, critical, v, a, w, kwh] of defaultEquipment) {
      await pool.query(
        `INSERT INTO equipment (
           home_id, id, name, category, confirmed_state, requested_state,
           critical, voltage_v, current_a, power_w, energy_kwh, last_command_id, updated_at_ms
         ) VALUES ($1, $2, $3, $4, 'on', 'on', $5, $6, $7, $8, $9, '', $10)
         ON CONFLICT (home_id, id) DO NOTHING`,
        [homeId, id, name, category, critical, v, a, w, kwh, now],
      );
    }

    const seedUsers = [
      {
        uid: 'uid_admin_demo',
        email: config.seedAdminEmail,
        password: config.seedAdminPassword,
        role: 'admin',
        displayName: 'Administrador Hogar Demo',
      },
      {
        uid: 'uid_node_energy',
        email: config.seedEnergyEmail,
        password: config.seedEnergyPassword,
        role: 'node_energy',
        displayName: 'Nodo Energético Wokwi',
      },
      {
        uid: 'uid_node_gateway',
        email: config.seedGatewayEmail,
        password: config.seedGatewayPassword,
        role: 'node_gateway',
        displayName: 'Nodo Gateway Wokwi',
      },
    ];

    for (const u of seedUsers) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query(
        `INSERT INTO users (uid, home_id, email, password_hash, role, display_name, created_at_ms)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (uid) DO NOTHING`,
        [u.uid, homeId, u.email.toLowerCase(), hash, u.role, u.displayName, now],
      );
    }
  }

  async function pruneHistory(limit: number): Promise<void> {
    // Keep only the latest `limit` telemetry history records per (home_id, type)
    await pool.query(
      `DELETE FROM telemetry_history
       WHERE id IN (
         SELECT id FROM (
           SELECT id,
                  ROW_NUMBER() OVER (PARTITION BY home_id, type ORDER BY timestamp_ms DESC, id DESC) AS rn
           FROM telemetry_history
         ) ranked
         WHERE rn > $1
       )`,
      [limit],
    );

    // Expire stale pending commands
    const now = Date.now();
    await pool.query(
      `UPDATE commands
       SET status = 'expired', reason = 'TTL expirado en servidor'
       WHERE status = 'pending' AND expires_at_ms < $1`,
      [now],
    );
    await pool.query(
      `DELETE FROM pending_commands WHERE expires_at_ms < $1`,
      [now],
    );
  }

  async function close(): Promise<void> {
    await pool.end();
  }

  return { pool, initAndSeed, pruneHistory, withTransaction, close };
}
