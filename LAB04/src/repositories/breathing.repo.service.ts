import * as Crypto from "expo-crypto"
import BaseService from "@/shared/logic/service/base.service"
import { SQLITE_SERVICE } from "@/packages/sqlite/sqlite.service"
import { BreathingSession, type BreathingTechniqueId } from "@/entities/breathing-session.entity"

interface BreathingRow {
    id: string
    started_at: string
    technique: BreathingTechniqueId
    planned_seconds: number
    elapsed_seconds: number
    completed: number
    created_at: string
    updated_at: string
}

function toEntity(row: BreathingRow): BreathingSession {
    const session = new BreathingSession()
    session.id = row.id
    session.startedAt = new Date(row.started_at)
    session.technique = row.technique
    session.plannedSeconds = row.planned_seconds
    session.elapsedSeconds = row.elapsed_seconds
    session.completed = row.completed === 1
    session.createdAt = new Date(row.created_at)
    session.updatedAt = new Date(row.updated_at)
    return session
}

export default class BreathingRepoService extends BaseService {
    static #instance: BreathingRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new BreathingRepoService()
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

    async persist(session: BreathingSession): Promise<BreathingSession> {
        const now = new Date().toISOString()
        if (!session.id) session.id = Crypto.randomUUID()
        if (!session.createdAt || Number.isNaN(session.createdAt.getTime())) {
            session.createdAt = new Date(now)
        }
        session.updatedAt = new Date(now)

        await this.db.runAsync(
            `INSERT INTO breathing_session
                (id, started_at, technique, planned_seconds, elapsed_seconds, completed, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
                started_at = excluded.started_at,
                technique = excluded.technique,
                planned_seconds = excluded.planned_seconds,
                elapsed_seconds = excluded.elapsed_seconds,
                completed = excluded.completed,
                updated_at = excluded.updated_at`,
            [
                session.id,
                session.startedAt.toISOString(),
                session.technique,
                session.plannedSeconds,
                session.elapsedSeconds,
                session.completed ? 1 : 0,
                session.createdAt.toISOString(),
                session.updatedAt.toISOString(),
            ],
        )
        return session
    }

    /** RF11: el historial solo muestra sesiones completadas. */
    async findCompleted(limit = 30): Promise<BreathingSession[]> {
        const rows = await this.db.getAllAsync<BreathingRow>(
            `SELECT * FROM breathing_session WHERE completed = 1 ORDER BY started_at DESC LIMIT ?`,
            [limit],
        )
        return rows.map(toEntity)
    }

    async clear(): Promise<void> {
        await this.db.runAsync(`DELETE FROM breathing_session`)
    }
}

export const BREATHING_REPO = BreathingRepoService.instance
