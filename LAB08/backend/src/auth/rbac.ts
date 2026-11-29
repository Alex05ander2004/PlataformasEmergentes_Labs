import type { FastifyReply, FastifyRequest } from 'fastify';
import type { UserRole } from '../schemas.js';

export interface AuthUser {
  uid: string;
  role: UserRole;
  homeId: string;
  displayName?: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthUser;
    user: AuthUser;
  }
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  try {
    await request.jwtVerify();
  } catch {
    return reply.code(401).send({ error: 'Token de autenticación inválido o expirado.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const user = request.user;
    if (!user) {
      return reply.code(401).send({ error: 'No autenticado.' });
    }
    const params = request.params as { homeId?: string };
    if (params.homeId && params.homeId !== user.homeId) {
      return reply.code(403).send({ error: 'Acceso denegado a este hogar.' });
    }
    if (!allowedRoles.includes(user.role)) {
      return reply.code(403).send({
        error: `Permisos insuficientes para el rol '${user.role}'.`,
      });
    }
  };
}
