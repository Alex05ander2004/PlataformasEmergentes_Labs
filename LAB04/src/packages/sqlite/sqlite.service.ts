import * as SQLite from "expo-sqlite"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"
import BaseService from "@/shared/logic/service/base.service"

/**
 * Conexión a la base de datos local, versión nativa.
 *
 * Sustituye a la combinación sql.js + TypeORM + localForage de la versión
 * web por expo-sqlite con persistencia nativa en el sistema de archivos del
 * dispositivo. Las fechas se guardan como texto ISO 8601 (comparables
 * lexicográficamente) y los arreglos como JSON.
 */

const DB_NAME = "animo.db"

const OP = GLOBAL_LOGGER.child("[SqliteService]")

const DDL = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS mood_entry (
    id TEXT PRIMARY KEY NOT NULL,
    recorded_at TEXT NOT NULL,
    level INTEGER NOT NULL,
    note TEXT,
    tags TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mood_entry_recorded_at ON mood_entry (recorded_at);

CREATE TABLE IF NOT EXISTS breathing_session (
    id TEXT PRIMARY KEY NOT NULL,
    started_at TEXT NOT NULL,
    technique TEXT NOT NULL,
    planned_seconds INTEGER NOT NULL,
    elapsed_seconds INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_breathing_session_started_at ON breathing_session (started_at);

CREATE TABLE IF NOT EXISTS app_setting (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
);
`

export default class SqliteService extends BaseService {
    private _db: SQLite.SQLiteDatabase | null = null

    private constructor() {
        super()
        OP.debug("Initializing SQLite Service...")
        void this.init()
    }

    private static _instance: SqliteService
    static get instance(): SqliteService {
        if (!this._instance) {
            this._instance = new SqliteService()
        }
        return this._instance
    }

    private async init(): Promise<void> {
        try {
            const db = await SQLite.openDatabaseAsync(DB_NAME)
            await db.execAsync(DDL)
            this._db = db
            OP.info("Database connection initialized successfully")
            this.setReady()
        } catch (error) {
            OP.error("Failed to initialize database", error)
        }
    }

    /** Base abierta y con el esquema aplicado. */
    public get db(): SQLite.SQLiteDatabase {
        if (!this._db) {
            throw new Error("Database connection is not initialized yet.")
        }
        return this._db
    }

    public verify(): boolean {
        return this._db !== null
    }
}

export const SQLITE_SERVICE = SqliteService.instance
