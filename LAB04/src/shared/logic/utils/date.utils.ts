/**
 * Utilidades de fecha en hora local.
 *
 * Todo el agrupado por día usa la zona horaria del dispositivo: un registro
 * de las 23:30 pertenece a ese día para la persona que lo escribió, aunque
 * en UTC caiga en el siguiente.
 */

/** Clave estable de un día, con formato AAAA-MM-DD en hora local. */
export function dayKey(date: Date): string {
    const year = date.getFullYear()
    const month = `${date.getMonth() + 1}`.padStart(2, "0")
    const day = `${date.getDate()}`.padStart(2, "0")
    return `${year}-${month}-${day}`
}

export function startOfDay(date: Date): Date {
    const copy = new Date(date)
    copy.setHours(0, 0, 0, 0)
    return copy
}

export function endOfDay(date: Date): Date {
    const copy = new Date(date)
    copy.setHours(23, 59, 59, 999)
    return copy
}

export function addDays(date: Date, days: number): Date {
    const copy = new Date(date)
    copy.setDate(copy.getDate() + days)
    return copy
}

export function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0)
}

export function endOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
}

export function isSameDay(a: Date, b: Date): boolean {
    return dayKey(a) === dayKey(b)
}

/** Lista de días consecutivos, de `from` a `to`, ambos incluidos. */
export function eachDay(from: Date, to: Date): Date[] {
    const days: Date[] = []
    let cursor = startOfDay(from)
    const limit = startOfDay(to)
    while (cursor <= limit) {
        days.push(cursor)
        cursor = addDays(cursor, 1)
    }
    return days
}

const MONTHS = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

/** Semana que empieza en lunes, como es costumbre en español. */
export const WEEKDAY_LABELS = ["L", "M", "X", "J", "V", "S", "D"] as const

/** Índice de columna en el calendario: 0 para lunes, 6 para domingo. */
export function weekdayIndex(date: Date): number {
    return (date.getDay() + 6) % 7
}

/** Mes y año con la inicial en mayúscula: «Septiembre de 2026». */
export function formatMonth(date: Date): string {
    const month = MONTHS[date.getMonth()]
    return `${month[0].toUpperCase()}${month.slice(1)} de ${date.getFullYear()}`
}

export function formatDayLong(date: Date): string {
    return `${date.getDate()} de ${MONTHS[date.getMonth()]} de ${date.getFullYear()}`
}

export function formatTime(date: Date): string {
    const hours = `${date.getHours()}`.padStart(2, "0")
    const minutes = `${date.getMinutes()}`.padStart(2, "0")
    return `${hours}:${minutes}`
}

/** Formato mm:ss para el temporizador de respiración. */
export function formatDuration(totalSeconds: number): string {
    const safe = Math.max(0, Math.round(totalSeconds))
    const minutes = Math.floor(safe / 60)
    const seconds = safe % 60
    return `${minutes}:${`${seconds}`.padStart(2, "0")}`
}
