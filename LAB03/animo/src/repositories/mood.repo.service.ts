import { Between } from "typeorm/browser"
import BaseSQLiteRepoService from "@/packages/sqlite/repo.service"
import { MoodEntry } from "@/entities/mood-entry.entity"

export default class MoodRepoService extends BaseSQLiteRepoService<MoodEntry> {

    static #instance: MoodRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new MoodRepoService()
        }
        return this.#instance
    }

    constructor() {
        super(MoodEntry)
    }

    /** RF6: registros del más reciente al más antiguo. */
    async findRecent(limit?: number): Promise<MoodEntry[]> {
        return this.repository.find({
            order: { recordedAt: "DESC" },
            ...(limit !== undefined && { take: limit }),
        })
    }

    /** RF5–RF7: registros dentro de un rango, ambos extremos incluidos. */
    async findBetween(from: Date, to: Date): Promise<MoodEntry[]> {
        return this.repository.find({
            where: { recordedAt: Between(from, to) },
            order: { recordedAt: "DESC" },
        })
    }

    async count(): Promise<number> {
        return this.repository.count()
    }

    /** RF14: borrado total. */
    async clear(): Promise<void> {
        await this.repository.clear()
    }
}

export const MOOD_REPO = MoodRepoService.instance
