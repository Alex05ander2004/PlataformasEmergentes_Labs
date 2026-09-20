import type { Repository } from "typeorm/browser"
import BaseService from "@/shared/logic/service/base.service"
import { SQLITE_SERVICE } from "@/packages/sqlite/sqlite.service"
import { AppSetting } from "@/entities/app-setting.entity"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"

const OP = GLOBAL_LOGGER.child("[Settings]")

/**
 * Acceso al almacén clave-valor de ajustes.
 *
 * No usa BaseSQLiteRepoService porque AppSetting no extiende BaseEntity:
 * su clave primaria es el nombre del ajuste, no un uuid generado.
 */
export default class SettingsRepoService extends BaseService {

    #repository!: Repository<AppSetting>

    static #instance: SettingsRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new SettingsRepoService()
        }
        return this.#instance
    }

    constructor() {
        super()
        SQLITE_SERVICE.onReady(() => {
            this.#repository = SQLITE_SERVICE.connection.getRepository(AppSetting)
            this.setReady()
        })
    }

    async read<T>(key: string, fallback: T): Promise<T> {
        const row = await this.#repository.findOneBy({ key })
        if (!row) return fallback
        try {
            return JSON.parse(row.value) as T
        } catch (error) {
            OP.warn(`Ajuste ilegible, se usa el valor por defecto: ${key}`, error)
            return fallback
        }
    }

    async write<T>(key: string, value: T): Promise<void> {
        const row = new AppSetting()
        row.key = key
        row.value = JSON.stringify(value)
        await this.#repository.save(row)
    }

    async remove(key: string): Promise<void> {
        await this.#repository.delete({ key })
    }

    async clear(): Promise<void> {
        await this.#repository.clear()
    }
}

export const SETTINGS_REPO = SettingsRepoService.instance
