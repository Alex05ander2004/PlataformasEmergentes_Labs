import * as Crypto from "expo-crypto"
import BaseService from "@/shared/logic/service/base.service"
import { SQLITE_SERVICE } from "@/packages/sqlite/sqlite.service"
import { MoodEntry, type MoodLevel } from "@/entities/mood-entry.entity"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"

const OP = GLOBAL_LOGGER.child("[MoodRepo]")

interface MoodRow {
    id: string
    recorded_at: string
    level: MoodLevel
    note: string | null
    tags: string
    created_at: string
    updated_at: string
}

function toEntity(row: MoodRow): MoodEntry {
    const entry = new MoodEntry()
    entry.id = row.id
    entry.recordedAt = new Date(row.recorded_at)
    entry.level = row.level
    entry.note = row.note
    entry.tagsRaw = row.tags
    entry.createdAt = new Date(row.created_at)
    entry.updatedAt = new Date(row.updated_at)
    return entry
}

export default class MoodRepoService extends BaseService {
    static #instance: MoodRepoService
    static get instance() {
        if (!this.#instance) {
            this.#instance = new MoodRepoService()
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

    async persist(entry: MoodEntry): Promise<MoodEntry> {
        const trace = OP.trace()
        try {
            const now = new Date().toISOString()
            if (!entry.id) entry.id = Crypto.randomUUID()
            if (!entry.createdAt || Number.isNaN(entry.createdAt.getTime())) {
                entry.createdAt = new Date(now)
            }
            entry.updatedAt = new Date(now)

            await this.db.runAsync(
                `INSERT INTO mood_entry (id, recorded_at, level, note, tags, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT(id) DO UPDATE SET
                    recorded_at = excluded.recorded_at,
                    level = excluded.level,
                    note = excluded.note,
                    tags = excluded.tags,
                    updated_at = excluded.updated_at`,
                [
                    entry.id,
                    entry.recordedAt.toISOString(),
                    entry.level,
                    entry.note,
                    entry.tagsRaw,
                    entry.createdAt.toISOString(),
                    entry.updatedAt.toISOString(),
                ],
            )
            return entry
        } finally {
            trace.end()
        }
    }

    async remove(entity: MoodEntry): Promise<MoodEntry> {
        await this.db.runAsync(`DELETE FROM mood_entry WHERE id = ?`, [entity.id])
        return entity
    }

    async findById(id: string): Promise<MoodEntry | null> {
        const row = await this.db.getFirstAsync<MoodRow>(
            `SELECT * FROM mood_entry WHERE id = ?`,
            [id],
        )
        return row ? toEntity(row) : null
    }

    async findAll(): Promise<MoodEntry[]> {
        const rows = await this.db.getAllAsync<MoodRow>(`SELECT * FROM mood_entry`)
        return rows.map(toEntity)
    }

    /** RF6: registros del más reciente al más antiguo. */
    async findRecent(limit?: number): Promise<MoodEntry[]> {
        const sql =
            `SELECT * FROM mood_entry ORDER BY recorded_at DESC` +
            (limit !== undefined ? ` LIMIT ?` : ``)
        const rows = limit !== undefined
            ? await this.db.getAllAsync<MoodRow>(sql, [limit])
            : await this.db.getAllAsync<MoodRow>(sql)
        return rows.map(toEntity)
    }

    /** RF5–RF7: registros dentro de un rango, ambos extremos incluidos. */
    async findBetween(from: Date, to: Date): Promise<MoodEntry[]> {
        const rows = await this.db.getAllAsync<MoodRow>(
            `SELECT * FROM mood_entry WHERE recorded_at BETWEEN ? AND ? ORDER BY recorded_at DESC`,
            [from.toISOString(), to.toISOString()],
        )
        return rows.map(toEntity)
    }

    async count(): Promise<number> {
        const row = await this.db.getFirstAsync<{ total: number }>(
            `SELECT COUNT(*) AS total FROM mood_entry`,
        )
        return row?.total ?? 0
    }

    /** RF14: borrado total. */
    async clear(): Promise<void> {
        await this.db.runAsync(`DELETE FROM mood_entry`)
    }
}

export const MOOD_REPO = MoodRepoService.instance
