import { createContext, useContext } from "react"
import type { MoodDraft, MoodRecord } from "@/features/mood/mood.mapper"

export type MoodStatus = "loading" | "ready" | "error"

export interface MoodApi {
    status: MoodStatus
    /** Todos los registros, del más reciente al más antiguo. */
    records: MoodRecord[]
    create: (draft: MoodDraft) => Promise<void>
    update: (id: string, draft: MoodDraft) => Promise<void>
    remove: (id: string) => Promise<void>
    reload: () => Promise<void>
}

export const MoodContext = createContext<MoodApi | null>(null)

export function useMood(): MoodApi {
    const context = useContext(MoodContext)
    if (!context) {
        throw new Error("useMood debe usarse dentro de MoodProvider")
    }
    return context
}
