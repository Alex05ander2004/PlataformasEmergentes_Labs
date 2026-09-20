import { type Logger } from "@/packages/logger/logger";

/**
 * IRepository
 * 
 * Contrato base para cualquier servicio de persistencia.
 * Ahora sigue la convención (payload, logger?) para trazabilidad total.
 */
export interface IRepository<T> {
    findAll(payload?: unknown, logger?: Logger): Promise<T[]>;
    findById(id: string, logger?: Logger): Promise<T | null>;
    persist(entity: T, logger?: Logger): Promise<T>;
    remove(entity: T, logger?: Logger): Promise<T>;
}

/**
 * IPaginable
 */
export interface IPaginable<T> {
    findPaginated(params: { page: number; limit: number }, logger?: Logger): Promise<{
        items: T[];
        total: number;
        hasMore: boolean;
    }>;
}
