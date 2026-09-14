/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-function-type */
import { Capacitor } from "@capacitor/core";
import initSqlJs from "sql.js";
import { DataSource } from "typeorm/browser";
import { SQLITE_ENTITIES as ENTITIES } from "@/app/config/sqlite.registry";
import { GLOBAL_LOGGER } from "../logger/logger";
import BaseService from "@/shared/logic/service/base.service";

/**
 * SQLite Entities
 */

const DB_NAME = "razorlyd_test";

const OP = GLOBAL_LOGGER.child("[SqliteService]")

let localForage: LocalForage; // Will be initialized dynamically

export default class SqliteService extends BaseService {

    private _connection: DataSource | null = null;

    /**
     * The database connection instance.
     */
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
                if (Capacitor.getPlatform() === "web") {
                    await this.configureWebConnection();
                } else {
                    await this.configureNativeConnection();
                }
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

    /**
     * Singleton instance getter.
     */
    private static _instance: SqliteService;

    static get instance(): SqliteService {
        if (!this._instance) {
            this._instance = new SqliteService();
        }
        return this._instance;
    }

    /**
     * Verify if the connection is initialized
     */

    public verify(): boolean {
        return this._connection?.isInitialized ?? false;
    }

    /**
     * Gets the database connection safely.
     */
    public get connection(): DataSource {
        if (!this._connection) {
            throw new Error("Database connection is not initialized yet.");
        }
        return this._connection;
    }

    /**
     * Initializes localForage by dynamically importing it and assigning it to the window object.
     */
    private async initLocalForage() {
        const localForageImport = await import("localforage");
        localForage = localForageImport.default;
        (window as any).localforage = localForage;
    }

    /**
     * Initializes sql.js by dynamically importing it and assigning it to the window object.
     */
    private async initSqlite() {
        const res = await initSqlJs({
            locateFile: (file: string) => {
                if (file.includes('.wasm')) return `/assets/sql/sql-wasm.wasm`
                return `/assets/sql/${file}`
            }
        });
        (window as any).SQL = res;
    }

    /**
     * Configures the database connection for native platforms using Cordova SQLite.
     */
    private async configureNativeConnection() {
        this._connection = new DataSource({
            type: "cordova",
            database: DB_NAME,
            migrationsTransactionMode: "none",
            location: "default",
            logging: ["error", "query", "schema"],
            synchronize: true,
            entities: ENTITIES,
        });

        OP.debug("SQLite Service initialized from NATIVE");
    }

    /**
     * Configures the database connection for web platforms using sql.js and localForage.
     */
    private async configureWebConnection() {
        localForage.config({
            description: "quest",
            driver: localForage.INDEXEDDB,
        });

        this._connection = new DataSource({
            type: "sqljs",
            autoSave: true,
            location: DB_NAME,
            useLocalForage: true,
            // logging: ["error", "query", "schema"],
            synchronize: true,
            entities: ENTITIES,
        });

        OP.debug("SQLite Service initialized from WEB");
    }
}

export const SQLITE_SERVICE = SqliteService.instance;