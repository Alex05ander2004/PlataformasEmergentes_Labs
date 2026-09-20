import { useCallback, useMemo, useState, type ReactNode } from "react"
import { MOOD_REPO } from "@/repositories/mood.repo.service"
import {
    applyDraft,
    newEntry,
    toRecord,
    type MoodDraft,
    type MoodRecord,
} from "@/features/mood/mood.mapper"
import { useOnStart } from "@/shared/logic/events/use-on-start.hook"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"
import { MoodContext, type MoodApi, type MoodStatus } from "./mood.context"

const OP = GLOBAL_LOGGER.child("[MoodProvider]")

/**
 * Estado compartido de los registros de ánimo.
 *
 * Se mantienen todos en memoria porque el calendario, los gráficos y el
 * resumen leen el mismo conjunto: así una edición o un borrado recalculan
 * las tres vistas sin volver a consultar la base (RF4). El volumen lo
 * permite, ya que un diario personal crece unos cientos de filas al año.
 */
export function MoodProvider({ children }: { children: ReactNode }) {
    const [status, setStatus] = useState<MoodStatus>("loading")
    const [records, setRecords] = useState<MoodRecord[]>([])

    const reload = useCallback(async () => {
        try {
            const rows = await MOOD_REPO.findRecent()
            setRecords(rows.map(toRecord))
            setStatus("ready")
        } catch (error) {
            OP.error("No se pudieron leer los registros", error)
            setStatus("error")
        }
    }, [])

    useOnStart(MOOD_REPO, () => {
        void reload()
    })

    const create = useCallback(
        async (draft: MoodDraft) => {
            await MOOD_REPO.persist(newEntry(draft))
            await reload()
        },
        [reload],
    )

    const update = useCallback(
        async (id: string, draft: MoodDraft) => {
            const entity = await MOOD_REPO.findById(id)
            if (!entity) throw new Error("El registro ya no existe")
            await MOOD_REPO.persist(applyDraft(entity, draft))
            await reload()
        },
        [reload],
    )

    const remove = useCallback(
        async (id: string) => {
            const entity = await MOOD_REPO.findById(id)
            if (!entity) return
            await MOOD_REPO.remove(entity)
            await reload()
        },
        [reload],
    )

    const api = useMemo<MoodApi>(
        () => ({ status, records, create, update, remove, reload }),
        [status, records, create, update, remove, reload],
    )

    return <MoodContext value={api}>{children}</MoodContext>
}
