/* eslint-disable @typescript-eslint/no-explicit-any */
import initSqlJs from "sql.js";
import { DataSource } from "typeorm/browser";
import { SQLITE_ENTITIES as ENTITIES } from "@/app/config/sqlite.registry";
import { GLOBAL_LOGGER } from "../logger/logger";
import BaseService from "@/shared/logic/service/base.service";
 
const DB_NAME = "animo_db";
 
const OP = GLOBAL_LOGGER.child("[SqliteService]")
 
let localForage: LocalForage;
 
export default class SqliteService extends BaseService {
 
    private _connection: DataSource | null = null;
    private static _instance: SqliteService;
 
    private constructor() {
        super();
        OP.debug("Initializing SQLite Service...");
        this.onReady(() => {
            OP.debug("SQLite Service is ready");
        });
        OP.timeAsync("init service", async () => {
            await this.initLocalForage();
            await this.initSqlite();
            try {
                await this.configureConnection();
                this._connection?.initialize().then(() => {
                    OP.info("Database connection initialized successfully");
                    this.setReady();
                }).catch(e => {
                    OP.error("Failed to initialize database connection", e);
                });
            } catch (e) {
                OP.error("Error configuring database connection", e);
            }
        })
    }
 
    async onReady(ft: () => void): Promise<void> {
        OP.debug("onReady called");
        await super.onReady(ft);
    }
 
    static get instance(): SqliteService {
        if (!this._instance) {
            this._instance = new SqliteService();
        }
        return this._instance;
    }
 
    public verify(): boolean {
        return this._connection?.isInitialized ?? false;
    }
 
    public get connection(): DataSource {
        if (!this._connection) {
            throw new Error("Database connection is not initialized yet.");
        }
        return this._connection;
    }
 
    private async initLocalForage() {
        const localForageImport = await import("localforage");
        localForage = localForageImport.default;
        (window as any).localforage = localForage;
    }
 
    private async initSqlite() {
        const res = await initSqlJs({
            locateFile: (file: string) => {
                if (file.includes('.wasm')) return `/assets/sql/sql-wasm.wasm`
                return `/assets/sql/${file}`
            }
        });
        (window as any).SQL = res;
    }
 
    private async configureConnection() {
        localForage.config({
            description: "Ánimo",
            driver: localForage.INDEXEDDB,
        });
 
        this._connection = new DataSource({
            type: "sqljs",
            autoSave: true,
            location: DB_NAME,
            useLocalForage: true,
            synchronize: true,
            entities: ENTITIES,
        });
 
        OP.debug("SQLite Service initialized over sql.js");
    }
}
 
export const SQLITE_SERVICE = SqliteService.instance;