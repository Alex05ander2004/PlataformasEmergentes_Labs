import { MoodEntry, type MoodLevel } from "@/entities/mood-entry.entity"
import { ACTIVITY_TAGS } from "./mood.catalog"
 
export interface MoodRecord {
    id: string
    recordedAt: Date
    level: MoodLevel
    note: string | null
    tags: string[]
}
 
export interface MoodDraft {
    level: MoodLevel
    note: string | null
    tags: string[]
    recordedAt: Date
}
 
function parseTags(raw: string): string[] {
    try {
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        return parsed.filter((tag): tag is string => typeof tag === "string" && ACTIVITY_TAGS.includes(tag))
    } catch {
        return []
    }
}
 
export function toRecord(entity: MoodEntry): MoodRecord {
    return {
        id: entity.id,
        recordedAt: new Date(entity.recordedAt),
        level: entity.level,
        note: entity.note,
        tags: parseTags(entity.tagsRaw),
    }
}
 
export function applyDraft(entity: MoodEntry, draft: MoodDraft): MoodEntry {
    entity.level = draft.level
    entity.note = draft.note?.trim() ? draft.note.trim() : null
    entity.tagsRaw = JSON.stringify(draft.tags)
    entity.recordedAt = draft.recordedAt
    return entity
}
 
export function newEntry(draft: MoodDraft): MoodEntry {
    return applyDraft(new MoodEntry(), draft)
}