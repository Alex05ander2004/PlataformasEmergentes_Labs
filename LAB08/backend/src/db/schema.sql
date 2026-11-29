-- HomeIT Care PostgreSQL Schema
-- All timestamps are stored as BIGINT UTC epoch milliseconds to match
-- the exact wire contract of the Flutter app and ESP32 nodes.

CREATE TABLE IF NOT EXISTS homes (
  id TEXT PRIMARY KEY,
  created_at_ms BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member', 'node_energy', 'node_gateway')),
  display_name TEXT NOT NULL,
  created_at_ms BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS home_configurations (
  home_id TEXT PRIMARY KEY REFERENCES homes(id) ON DELETE CASCADE,
  home_name TEXT NOT NULL,
  telemetry_interval_ms INTEGER NOT NULL,
  command_poll_interval_ms INTEGER NOT NULL,
  history_interval_ms INTEGER NOT NULL,
  node_offline_timeout_ms INTEGER NOT NULL,
  latency_warning_ms DOUBLE PRECISION NOT NULL CHECK (latency_warning_ms > 0),
  packet_loss_critical_pct DOUBLE PRECISION NOT NULL CHECK (packet_loss_critical_pct >= 0 AND packet_loss_critical_pct <= 100),
  power_warning_w DOUBLE PRECISION NOT NULL CHECK (power_warning_w > 0),
  daily_kwh_warning DOUBLE PRECISION NOT NULL,
  temp_min_c DOUBLE PRECISION NOT NULL,
  temp_max_c DOUBLE PRECISION NOT NULL,
  humidity_min_pct DOUBLE PRECISION NOT NULL,
  humidity_max_pct DOUBLE PRECISION NOT NULL,
  updated_at_ms BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS nodes (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  node_id TEXT NOT NULL CHECK (node_id IN ('energy', 'gateway')),
  online BOOLEAN NOT NULL,
  version TEXT NOT NULL,
  last_heartbeat_at_ms BIGINT NOT NULL,
  last_error TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (home_id, node_id)
);

CREATE TABLE IF NOT EXISTS devices (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  internal_id TEXT NOT NULL,
  name TEXT NOT NULL,
  ip TEXT NOT NULL,
  mac TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('celular', 'computadora', 'laptop', 'televisor', 'consola', 'router', 'otros')),
  recognition_status TEXT NOT NULL CHECK (recognition_status IN ('known', 'unknown')),
  is_online BOOLEAN NOT NULL,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  first_seen_at_ms BIGINT NOT NULL,
  last_seen_at_ms BIGINT NOT NULL,
  PRIMARY KEY (home_id, id)
);

CREATE INDEX IF NOT EXISTS idx_devices_home_last_seen
  ON devices (home_id, last_seen_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_devices_home_status
  ON devices (home_id, recognition_status);

CREATE TABLE IF NOT EXISTS equipment (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  id TEXT NOT NULL CHECK (id IN ('router', 'computer', 'tv', 'fridge')),
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'otros',
  confirmed_state TEXT NOT NULL CHECK (confirmed_state IN ('on', 'off', 'unknown')),
  requested_state TEXT NOT NULL CHECK (requested_state IN ('on', 'off', 'unknown')),
  critical BOOLEAN NOT NULL DEFAULT FALSE,
  voltage_v DOUBLE PRECISION NOT NULL DEFAULT 0,
  current_a DOUBLE PRECISION NOT NULL DEFAULT 0,
  power_w DOUBLE PRECISION NOT NULL DEFAULT 0,
  energy_kwh DOUBLE PRECISION NOT NULL DEFAULT 0,
  last_command_id TEXT NOT NULL DEFAULT '',
  updated_at_ms BIGINT NOT NULL,
  PRIMARY KEY (home_id, id)
);

CREATE TABLE IF NOT EXISTS telemetry_current (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('network', 'energy', 'environment')),
  payload JSONB NOT NULL,
  timestamp_ms BIGINT NOT NULL,
  PRIMARY KEY (home_id, type)
);

CREATE TABLE IF NOT EXISTS telemetry_history (
  id BIGSERIAL PRIMARY KEY,
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('network', 'energy', 'environment')),
  payload JSONB NOT NULL,
  timestamp_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_history_lookup
  ON telemetry_history (home_id, type, timestamp_ms DESC);

CREATE TABLE IF NOT EXISTS alerts (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('info', 'warning', 'critical')),
  source TEXT NOT NULL,
  equipment_id TEXT NOT NULL DEFAULT 'home',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new', 'reviewed', 'resolved')),
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL,
  PRIMARY KEY (home_id, id)
);

CREATE INDEX IF NOT EXISTS idx_alerts_home_created
  ON alerts (home_id, created_at_ms DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_home_status
  ON alerts (home_id, status);

CREATE TABLE IF NOT EXISTS commands (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  equipment_id TEXT NOT NULL CHECK (equipment_id IN ('router', 'computer', 'tv', 'fridge')),
  action TEXT NOT NULL CHECK (action IN ('on', 'off')),
  requested_by TEXT NOT NULL,
  created_at_ms BIGINT NOT NULL,
  expires_at_ms BIGINT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'executed', 'rejected', 'expired')),
  executed_at_ms BIGINT,
  reason TEXT,
  PRIMARY KEY (home_id, id)
);

CREATE INDEX IF NOT EXISTS idx_commands_home_created
  ON commands (home_id, created_at_ms DESC);

CREATE TABLE IF NOT EXISTS pending_commands (
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  equipment_id TEXT NOT NULL CHECK (equipment_id IN ('router', 'computer', 'tv', 'fridge')),
  command_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('on', 'off')),
  created_at_ms BIGINT NOT NULL,
  expires_at_ms BIGINT NOT NULL,
  PRIMARY KEY (home_id, equipment_id)
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  home_id TEXT NOT NULL REFERENCES homes(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  source TEXT NOT NULL,
  timestamp_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_home_timestamp
  ON events (home_id, timestamp_ms DESC);
CREATE INDEX IF NOT EXISTS idx_events_home_category
  ON events (home_id, category, timestamp_ms DESC);
