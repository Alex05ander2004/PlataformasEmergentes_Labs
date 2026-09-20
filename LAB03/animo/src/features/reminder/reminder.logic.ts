/** Lógica de horarios del recordatorio diario (RF12). */

/** Convierte "HH:mm" en minutos desde medianoche, o null si no es válido. */
export function parseTime(time: string): number | null {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time)
    if (!match) return null
    const hours = Number(match[1])
    const minutes = Number(match[2])
    if (hours > 23 || minutes > 59) return null
    return hours * 60 + minutes
}

/** Momento de hoy correspondiente a "HH:mm". */
export function todayAt(time: string, now: Date = new Date()): Date | null {
    const minutes = parseTime(time)
    if (minutes === null) return null
    const target = new Date(now)
    target.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
    return target
}

/** Próxima vez que toca el aviso: hoy si aún no pasó, mañana si ya pasó. */
export function nextOccurrence(time: string, now: Date = new Date()): Date | null {
    const target = todayAt(time, now)
    if (!target) return null
    if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1)
    }
    return target
}

/**
 * Decide si mostrar el aviso dentro de la aplicación al abrirla: el
 * recordatorio está activo, la hora ya pasó y hoy no hay ningún registro.
 */
export function shouldShowInAppNotice(
    enabled: boolean,
    time: string,
    hasEntryToday: boolean,
    now: Date = new Date(),
): boolean {
    if (!enabled || hasEntryToday) return false
    const target = todayAt(time, now)
    return target !== null && now.getTime() >= target.getTime()
}
