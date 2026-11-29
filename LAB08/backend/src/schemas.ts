import { z } from 'zod';

export const RoleSchema = z.enum(['admin', 'member', 'node_energy', 'node_gateway']);
export type UserRole = z.infer<typeof RoleSchema>;

export const LoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const AnonymousAuthBodySchema = z.object({
  clientKey: z.string().optional(),
  homeId: z.string().min(1).optional(),
  displayName: z.string().min(1).max(80).optional(),
});

export const ConfigurationSchema = z.object({
  homeName: z.string().min(1).max(120),
  telemetryIntervalMs: z.number().int().min(500).max(60000),
  commandPollIntervalMs: z.number().int().min(500).max(60000),
  historyIntervalMs: z.number().int().min(5000).max(3600000),
  nodeOfflineTimeoutMs: z.number().int().min(3000).max(300000),
  latencyWarningMs: z.number().positive(),
  packetLossCriticalPct: z.number().min(0).max(100),
  powerWarningW: z.number().positive(),
  dailyKwhWarning: z.number().positive(),
  tempMinC: z.number(),
  tempMaxC: z.number(),
  humidityMinPct: z.number().min(0).max(100),
  humidityMaxPct: z.number().min(0).max(100),
});

export const NodeHeartbeatSchema = z.object({
  nodeId: z.enum(['energy', 'gateway']),
  online: z.boolean(),
  version: z.string().min(1).max(32),
  lastHeartbeatAt: z.number().int().nonnegative().optional(),
  lastError: z.string().max(300).optional().default(''),
});

export const DeviceCategorySchema = z.enum([
  'celular',
  'computadora',
  'laptop',
  'televisor',
  'consola',
  'router',
  'otros',
]);

export const DeviceRecognitionSchema = z.enum(['known', 'unknown']);

export const DevicePutSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  internalId: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  ip: z.string().min(1).max(64),
  mac: z.string().min(1).max(64),
  category: DeviceCategorySchema,
  recognitionStatus: DeviceRecognitionSchema,
  isOnline: z.boolean(),
  isNew: z.boolean().optional().default(false),
  firstSeenAt: z.number().int().nonnegative().optional(),
  lastSeenAt: z.number().int().nonnegative().optional(),
});

export const DevicePatchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: DeviceCategorySchema.optional(),
  recognitionStatus: DeviceRecognitionSchema.optional(),
  isOnline: z.boolean().optional(),
  isNew: z.boolean().optional(),
  lastSeenAt: z.number().int().nonnegative().optional(),
});

export const EquipmentIdSchema = z.enum(['router', 'computer', 'tv', 'fridge']);
export const EquipmentPowerStateSchema = z.enum(['on', 'off', 'unknown']);

export const EquipmentPatchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z.string().min(1).max(64).optional(),
  confirmedState: EquipmentPowerStateSchema.optional(),
  requestedState: EquipmentPowerStateSchema.optional(),
  critical: z.boolean().optional(),
  voltageV: z.number().min(0).max(300).optional(),
  currentA: z.number().min(0).optional(),
  powerW: z.number().min(0).optional(),
  energyKwh: z.number().min(0).optional(),
  lastCommandId: z.string().max(120).optional(),
  updatedAt: z.number().int().nonnegative().optional(),
});

export const NetworkTelemetrySchema = z.object({
  latencyMs: z.number().min(0),
  packetLossPct: z.number().min(0).max(100),
  quality: z.enum(['good', 'fair', 'poor', 'disconnected']),
  knownDevicesCount: z.number().int().min(0).optional().default(0),
  unknownDevicesCount: z.number().int().min(0).optional().default(0),
  simulated: z.boolean().optional().default(true),
  timestamp: z.number().int().nonnegative().optional(),
});

export const EnvironmentTelemetrySchema = z.object({
  temperatureC: z.number(),
  humidityPct: z.number().min(0).max(100),
  status: z.enum(['normal', 'abnormal']),
  simulated: z.boolean().optional().default(true),
  timestamp: z.number().int().nonnegative().optional(),
});

export const EquipmentEnergySnapshotSchema = z.object({
  currentA: z.number().min(0),
  powerW: z.number().min(0),
  energyKwh: z.number().min(0),
  relayOn: z.boolean(),
});

export const EnergyTelemetrySchema = z.object({
  voltageV: z.number().min(0).max(300),
  totalCurrentA: z.number().min(0),
  totalPowerW: z.number().min(0),
  totalEnergyKwh: z.number().min(0),
  powerOutage: z.boolean().optional().default(false),
  simulated: z.boolean().optional().default(true),
  timestamp: z.number().int().nonnegative().optional(),
  perEquipment: z.record(z.string(), EquipmentEnergySnapshotSchema).optional().default({}),
});

export const AlertPutSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  type: z.string().min(1).max(64),
  priority: z.enum(['info', 'warning', 'critical']),
  source: z.string().min(1).max(64),
  equipmentId: z.string().min(1).max(64).optional().default('home'),
  title: z.string().min(1).max(160).optional().default('Alerta del sistema'),
  description: z.string().min(1).max(500),
  recommendation: z.string().max(500).optional().default(''),
  status: z.enum(['new', 'reviewed', 'resolved']).default('new'),
  createdAt: z.number().int().nonnegative().optional(),
  updatedAt: z.number().int().nonnegative().optional(),
});

export const AlertStatusPatchSchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved']),
});

export const CreateCommandSchema = z.object({
  equipmentId: EquipmentIdSchema,
  action: z.enum(['on', 'off']),
  requestedBy: z.string().min(1).max(120).optional(),
  ttlMs: z.number().int().min(5000).max(300000).optional().default(30000),
});

export const UpdateCommandSchema = z.object({
  status: z.enum(['pending', 'executed', 'rejected', 'expired']),
  executedAt: z.number().int().nonnegative().optional(),
  reason: z.string().max(300).nullable().optional(),
});

export const EventPostSchema = z.object({
  category: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(500),
  source: z.string().min(1).max(64),
  timestamp: z.number().int().nonnegative().optional(),
});
