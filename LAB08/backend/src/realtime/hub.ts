export interface RealtimeSocket {
  readonly readyState: number;
  send(data: string): void;
  on(event: string, listener: (...args: unknown[]) => void): unknown;
}

export type RealtimeEventType =
  | 'snapshot'
  | 'configuration'
  | 'nodes'
  | 'devices'
  | 'equipment'
  | 'telemetry.network'
  | 'telemetry.energy'
  | 'telemetry.environment'
  | 'alerts'
  | 'commands'
  | 'pong';

export interface RealtimeMessage {
  type: RealtimeEventType;
  homeId: string;
  timestamp: number;
  data: unknown;
}

export class RealtimeHub {
  private readonly rooms = new Map<string, Set<RealtimeSocket>>();

  subscribe(homeId: string, socket: RealtimeSocket): void {
    let room = this.rooms.get(homeId);
    if (!room) {
      room = new Set<RealtimeSocket>();
      this.rooms.set(homeId, room);
    }
    room.add(socket);

    socket.on('close', () => {
      this.unsubscribe(homeId, socket);
    });
    socket.on('error', () => {
      this.unsubscribe(homeId, socket);
    });
  }

  unsubscribe(homeId: string, socket: RealtimeSocket): void {
    const room = this.rooms.get(homeId);
    if (!room) return;
    room.delete(socket);
    if (room.size === 0) {
      this.rooms.delete(homeId);
    }
  }

  broadcast(homeId: string, type: RealtimeEventType, data: unknown): void {
    const room = this.rooms.get(homeId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify({
      type,
      homeId,
      timestamp: Date.now(),
      data,
    } satisfies RealtimeMessage);

    for (const socket of room) {
      if (socket.readyState === 1 /* OPEN */) {
        socket.send(payload);
      }
    }
  }

  sendTo(socket: RealtimeSocket, homeId: string, type: RealtimeEventType, data: unknown): void {
    if (socket.readyState !== 1) return;
    const payload = JSON.stringify({
      type,
      homeId,
      timestamp: Date.now(),
      data,
    } satisfies RealtimeMessage);
    socket.send(payload);
  }

  clientCount(homeId?: string): number {
    if (homeId) return this.rooms.get(homeId)?.size ?? 0;
    let total = 0;
    for (const room of this.rooms.values()) {
      total += room.size;
    }
    return total;
  }
}
