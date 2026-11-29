import type { FastifyInstance } from 'fastify';
import type { AuthUser } from '../auth/rbac.js';
import type { HomeStore } from '../db/store.js';
import type { RealtimeHub } from '../realtime/hub.js';

export function registerWsRoute(app: FastifyInstance, store: HomeStore, hub: RealtimeHub) {
  app.get('/ws', { websocket: true, schema: { hide: true } }, async (socket, req) => {
    const q = req.query as { token?: string; homeId?: string };
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const token = q.token ?? bearer;

    if (!token) {
      socket.close(4401, 'Missing token');
      return;
    }

    let user: AuthUser;
    try {
      user = app.jwt.verify<AuthUser>(token);
    } catch {
      socket.close(4401, 'Invalid token');
      return;
    }

    const homeId = q.homeId ?? user.homeId;
    if (homeId !== user.homeId) {
      socket.close(4403, 'Forbidden homeId');
      return;
    }

    hub.subscribe(homeId, socket);

    // Send initial full snapshot immediately upon connection (1 round-trip like Firebase RTDB)
    try {
      const snapshot = await store.getFullSnapshot(homeId);
      hub.sendTo(socket, homeId, 'snapshot', snapshot);
    } catch (err) {
      app.log.error({ err }, 'Failed to send initial WebSocket snapshot');
    }

    socket.on('message', (raw: Buffer | string) => {
      const text = raw.toString().trim();
      if (text === 'ping' || text === '{"type":"ping"}') {
        hub.sendTo(socket, homeId, 'pong', { ok: true });
      }
    });
  });
}
