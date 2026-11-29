export interface AppConfig {
  port: number;
  host: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  defaultHomeId: string;
  corsOrigin: string;
  appClientKey: string;
  historyRetentionLimit: number;
  seedAdminEmail: string;
  seedAdminPassword: string;
  seedEnergyEmail: string;
  seedEnergyPassword: string;
  seedGatewayEmail: string;
  seedGatewayPassword: string;
}

export function loadConfig(): AppConfig {
  const jwtSecret = process.env.JWT_SECRET ?? 'dev-homeit-jwt-secret-change-in-prod';
  return {
    port: Number(process.env.PORT ?? 3000),
    host: process.env.HOST ?? '0.0.0.0',
    databaseUrl:
      process.env.DATABASE_URL ??
      'postgres://homeit:homeit_password@localhost:5432/homeit_care',
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    defaultHomeId: process.env.DEFAULT_HOME_ID ?? 'home_demo',
    corsOrigin: process.env.CORS_ORIGIN ?? '*',
    appClientKey: process.env.APP_CLIENT_KEY ?? 'homeit-demo-client-key',
    historyRetentionLimit: Number(process.env.HISTORY_RETENTION_LIMIT ?? 500),
    seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? 'admin@homeit.local',
    seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? 'AdminHomeIT2026!',
    seedEnergyEmail: process.env.SEED_ENERGY_EMAIL ?? 'node-energy@homeit.local',
    seedEnergyPassword: process.env.SEED_ENERGY_PASSWORD ?? 'EnergyNode2026!',
    seedGatewayEmail: process.env.SEED_GATEWAY_EMAIL ?? 'node-gateway@homeit.local',
    seedGatewayPassword: process.env.SEED_GATEWAY_PASSWORD ?? 'GatewayNode2026!',
  };
}
