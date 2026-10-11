import { type Logger } from "@/packages/logger/logger";
 
export interface IRepository<T> {
    findAll(payload?: unknown, logger?: Logger): Promise<T[]>;
    findById(id: string, logger?: Logger): Promise<T | null>;
    persist(entity: T, logger?: Logger): Promise<T>;
    remove(entity: T, logger?: Logger): Promise<T>;
}