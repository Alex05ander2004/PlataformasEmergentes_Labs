import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db/pool.js';
import { RealtimeHub } from './realtime/hub.js';

async function main() {
  const config = loadConfig();
  const db = createDatabase(config);
  const hub = new RealtimeHub();

  await db.initAndSeed();

  const app = await buildApp({ config, db, hub });

  // Background retention + expired command cleanup every 5 minutes
  const pruneTimer = setInterval(() => {
    db.pruneHistory(config.historyRetentionLimit).catch((err) => {
      app.log.error({ err }, 'Error pruning telemetry history');
    });
  }, 5 * 60 * 1000);
  pruneTimer.unref();

  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}, shutting down...`);
    clearInterval(pruneTimer);
    await app.close();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: config.port, host: config.host });
  app.log.info(`HomeIT Care backend listening on http://${config.host}:${config.port}`);
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
