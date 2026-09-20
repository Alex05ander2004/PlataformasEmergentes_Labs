import BaseService from "@/shared/logic/service/base.service";
import type { EntityTarget, Repository, FindOptionsWhere } from "typeorm/browser";
import { SQLITE_SERVICE } from "./sqlite.service";
import type { BaseEntity } from "./base/base.entity";
import { GLOBAL_LOGGER, type Logger } from "@/packages/logger/logger";
import { type IRepository } from "@/shared/contracts/repository.contract";

/**
 * BaseSQLiteRepoService
 * 
 * Clase base para servicios de persistencia SQLite.
 * Implementa IRepository y sigue la convención (payload, logger?).
 */
export default class BaseSQLiteRepoService<ENTITY extends BaseEntity, TARGET extends EntityTarget<ENTITY> = EntityTarget<ENTITY>>
    extends BaseService
    implements IRepository<ENTITY> {
    private _repository!: Repository<ENTITY>;
    protected defaultLog = GLOBAL_LOGGER.child("[SQLiteRepo]");

    protected constructor(EntityTarget: TARGET) {
        super()
        SQLITE_SERVICE.onReady(() => {
            this._repository = SQLITE_SERVICE.connection.getRepository(EntityTarget);
            this.setReady();
        })
    }

    public get isInitialized(): boolean {
        return this._repository !== undefined;
    }

    protected get repository(): Repository<ENTITY> {
        if (!this.isInitialized) {
            throw new Error("Repository not initialized");
        }
        return this._repository;
    }

    public async persist(entity: ENTITY, logger: Logger = this.defaultLog) {
        const trace = logger.trace(`persist:${this.constructor.name}`);
        try {
            return await this.repository.save(entity);
        } finally {
            trace.end();
        }
    }

    public async remove(entity: ENTITY, logger: Logger = this.defaultLog) {
        const trace = logger.trace(`remove:${this.constructor.name}`);
        try {
            return await this.repository.remove(entity);
        } finally {
            trace.end();
        }
    }

    public async findById(id: string, logger: Logger = this.defaultLog) {
        const trace = logger.trace(`findById:${this.constructor.name}`);
        try {
            const results = await this.repository.findBy({ id } as FindOptionsWhere<ENTITY>);
            return results[0] || null;
        } finally {
            trace.end();
        }
    }

    public async findAll(_?: unknown, logger: Logger = this.defaultLog) {
        const trace = logger.trace(`findAll:${this.constructor.name}`);
        try {
            return await this.repository.find();
        } finally {
            trace.end();
        }
    }
}