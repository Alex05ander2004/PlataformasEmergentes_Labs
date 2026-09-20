import BaseSQLiteRepoService from "@/packages/sqlite/repo.service"
import { BreathingSession } from "@/entities/breathing-session.entity"

export default class BreathingRepoService extends BaseSQLiteRepoService<BreathingSession> {

    static #instance: BreathingRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new BreathingRepoService()
        }
        return this.#instance
    }

    constructor() {
        super(BreathingSession)
    }

    /** RF11: el historial solo muestra sesiones completadas. */
    async findCompleted(limit = 30): Promise<BreathingSession[]> {
        return this.repository.find({
            where: { completed: true },
            order: { startedAt: "DESC" },
            take: limit,
        })
    }

    async clear(): Promise<void> {
        await this.repository.clear()
    }
}

export const BREATHING_REPO = BreathingRepoService.instance
