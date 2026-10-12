import BaseService from "@/shared/logic/service/base.service"
import { SQLITE_SERVICE } from "@/packages/sqlite/sqlite.service"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"

const OP = GLOBAL_LOGGER.child("[Settings]")

/** Acceso al almacén clave-valor de ajustes. */
export default class SettingsRepoService extends BaseService {
    static #instance: SettingsRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new SettingsRepoService()
        }
        return this.#instance
    }

    private constructor() {
        super()
        SQLITE_SERVICE.onReady(() => this.setReady())
    }

    private get db() {
        return SQLITE_SERVICE.db
    }

    async read<T>(key: string, fallback: T): Promise<T> {
        const row = await this.db.getFirstAsync<{ value: string }>(
            `SELECT value FROM app_setting WHERE key = ?`,
            [key],
        )
        if (!row) return fallback
        try {
            return JSON.parse(row.value) as T
        } catch (error) {
            OP.warn(`Ajuste ilegible, se usa el valor por defecto: ${key}`, error)
            return fallback
        }
    }

    async write<T>(key: string, value: T): Promise<void> {
        await this.db.runAsync(
            `INSERT INTO app_setting (key, value) VALUES (?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
            [key, JSON.stringify(value)],
        )
    }

    async remove(key: string): Promise<void> {
        await this.db.runAsync(`DELETE FROM app_setting WHERE key = ?`, [key])
    }

    async clear(): Promise<void> {
        await this.db.runAsync(`DELETE FROM app_setting`)
    }
}

export const SETTINGS_REPO = SettingsRepoService.instance
