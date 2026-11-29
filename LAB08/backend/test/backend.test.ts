import assert from 'node:assert/strict';
import test from 'node:test';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import type { Database } from '../src/db/pool.js';
import { RealtimeHub } from '../src/realtime/hub.js';
import {
  ConfigurationSchema,
  EnergyTelemetrySchema,
  EnvironmentTelemetrySchema,
  NetworkTelemetrySchema,
} from '../src/schemas.js';
import { resolveServerTimestamps } from '../src/utils/timestamps.js';

test('resolveServerTimestamps replaces nested Firebase .sv markers with server epoch ms', () => {
  const fixedNow = 1764380000123;
  const input = {
    voltageV: 220.5,
    timestamp: { '.sv': 'timestamp' },
    nested: { updatedAt: { '.sv': 'timestamp' }, keep: 'ok' },
  };
  const out = resolveServerTimestamps(input, fixedNow) as Record<string, unknown>;
  assert.equal(out.timestamp, fixedNow);
  assert.deepEqual(out.nested, { updatedAt: fixedNow, keep: 'ok' });
});

test('Zod schemas enforce database.rules.json bounds', () => {
  assert.equal(
    EnergyTelemetrySchema.safeParse({
      voltageV: 220,
      totalCurrentA: 1.5,
      totalPowerW: 330,
      totalEnergyKwh: 0.5,
      powerOutage: false,
    }).success,
    true,
  );

  // Voltage > 300 must be rejected
  assert.equal(
    EnergyTelemetrySchema.safeParse({
      voltageV: 350,
      totalCurrentA: 1.5,
      totalPowerW: 330,
      totalEnergyKwh: 0.5,
      powerOutage: false,
    }).success,
    false,
  );

  // Packet loss > 100 must be rejected
  assert.equal(
    NetworkTelemetrySchema.safeParse({
      latencyMs: 25,
      packetLossPct: 120,
      quality: 'poor',
    }).success,
    false,
  );

  // Humidity > 100 must be rejected
  assert.equal(
    EnvironmentTelemetrySchema.safeParse({
      temperatureC: 24,
      humidityPct: 105,
      status: 'abnormal',
    }).success,
    false,
  );

  // Configuration requires positive latencyWarningMs
  assert.equal(
    ConfigurationSchema.safeParse({
      homeName: 'Hogar',
      telemetryIntervalMs: 3000,
      commandPollIntervalMs: 2000,
      historyIntervalMs: 45000,
      nodeOfflineTimeoutMs: 15000,
      latencyWarningMs: 0,
      packetLossCriticalPct: 5,
      powerWarningW: 1800,
      dailyKwhWarning: 12,
      tempMinC: 15,
      tempMaxC: 30,
      humidityMinPct: 30,
      humidityMaxPct: 75,
    }).success,
    false,
  );
});

test('RealtimeHub isolates broadcasts by homeId', () => {
  const hub = new RealtimeHub();
  const receivedA: string[] = [];
  const receivedB: string[] = [];

  const mockSocket = (bucket: string[]) =>
    ({
      readyState: 1,
      send: (msg: string) => bucket.push(msg),
      on: () => undefined,
    }) as never;

  hub.subscribe('home_a', mockSocket(receivedA));
  hub.subscribe('home_b', mockSocket(receivedB));

  hub.broadcast('home_a', 'telemetry.energy', { voltageV: 220 });

  assert.equal(receivedA.length, 1);
  assert.equal(receivedB.length, 0);
  assert.equal(JSON.parse(receivedA[0]).type, 'telemetry.energy');
});

test('Swagger OpenAPI spec is served at /docs/json with Bearer auth and all routes', async () => {
  const stubDb = {
    pool: { query: async () => ({ rows: [], rowCount: 0 }) },
    initAndSeed: async () => undefined,
    pruneHistory: async () => undefined,
    withTransaction: async (fn: (c: unknown) => Promise<unknown>) => fn(null),
    close: async () => undefined,
  } as unknown as Database;

  const app = await buildApp({ config: loadConfig(), db: stubDb });
  await app.ready();

  const specRes = await app.inject({ method: 'GET', url: '/docs/json' });
  assert.equal(specRes.statusCode, 200);
  const spec = specRes.json();
  assert.equal(spec.openapi, '3.0.3');
  assert.equal(spec.info.title, 'HomeIT Care IoT API');
  assert.ok(spec.components.securitySchemes.bearerAuth);
  assert.ok(spec.paths['/api/v1/auth/login']);
  assert.ok(spec.paths['/api/v1/auth/anonymous']);
  assert.ok(spec.paths['/api/v1/homes/{homeId}/commands']);
  assert.ok(spec.paths['/api/v1/homes/{homeId}/telemetry/current/energy']);

  const uiRes = await app.inject({ method: 'GET', url: '/docs/static/index.html' });
  assert.ok(uiRes.statusCode === 200 || uiRes.statusCode === 302);

  await app.close();
});
