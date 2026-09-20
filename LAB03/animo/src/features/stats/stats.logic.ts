import type { MoodLevel } from "@/entities/mood-entry.entity"
import { dayKey, eachDay } from "@/shared/logic/utils/date.utils"

/**
 * Cálculos descriptivos del RF8. Son funciones puras sobre datos planos,
 * sin TypeORM de por medio, para poder probarlas sin abrir la base.
 */

export interface MoodSample {
    recordedAt: Date
    level: MoodLevel
    tags: string[]
}

/** Mínimo de registros para mostrar conclusiones en vez de un aviso. */
export const MIN_SAMPLES_FOR_SUMMARY = 7

/** Mínimo de registros por etiqueta antes de compararla con el promedio. */
export const MIN_SAMPLES_PER_TAG = 3

/** Cuántas etiquetas se muestran como asociadas a mejores días. */
export const TOP_TAGS = 3

export interface TagAssociation {
    tag: string
    /** Promedio de los registros que incluyen la etiqueta. */
    average: number
    /** Diferencia positiva frente al promedio general. */
    difference: number
    count: number
}

export interface MoodSummary {
    total: number
    /** Media aritmética, o null si no hay registros. */
    average: number | null
    /** Moda de los niveles, o null si no hay registros. */
    mostFrequent: MoodLevel | null
    /** Etiquetas asociadas a los días con mejor ánimo. */
    betterDayTags: TagAssociation[]
    /** true cuando faltan registros para sacar conclusiones. */
    insufficientData: boolean
}

export function average(levels: number[]): number | null {
    if (levels.length === 0) return null
    const total = levels.reduce((sum, value) => sum + value, 0)
    return total / levels.length
}

/**
 * Moda de los niveles. Ante un empate gana el nivel más alto, para no
 * insinuar un ánimo peor del que los datos respaldan.
 */
export function mostFrequentLevel(levels: MoodLevel[]): MoodLevel | null {
    if (levels.length === 0) return null

    const counts = new Map<MoodLevel, number>()
    for (const level of levels) {
        counts.set(level, (counts.get(level) ?? 0) + 1)
    }

    let best: MoodLevel | null = null
    let bestCount = -1
    for (const [level, count] of counts) {
        if (count > bestCount || (count === bestCount && best !== null && level > best)) {
            best = level
            bestCount = count
        }
    }
    return best
}

/**
 * Etiquetas cuyo promedio supera al promedio general.
 *
 * Es una comparación descriptiva, no una prueba de causalidad: la interfaz
 * la redacta como «suele aparecer junto a días con mejor ánimo».
 */
export function tagAssociations(samples: MoodSample[]): TagAssociation[] {
    const overall = average(samples.map(sample => sample.level))
    if (overall === null) return []

    const byTag = new Map<string, number[]>()
    for (const sample of samples) {
        for (const tag of sample.tags) {
            const levels = byTag.get(tag) ?? []
            levels.push(sample.level)
            byTag.set(tag, levels)
        }
    }

    const associations: TagAssociation[] = []
    for (const [tag, levels] of byTag) {
        if (levels.length < MIN_SAMPLES_PER_TAG) continue
        const tagAverage = average(levels)
        if (tagAverage === null) continue
        const difference = tagAverage - overall
        if (difference <= 0) continue
        associations.push({ tag, average: tagAverage, difference, count: levels.length })
    }

    return associations
        .sort((a, b) => b.difference - a.difference)
        .slice(0, TOP_TAGS)
}

export function summarize(samples: MoodSample[]): MoodSummary {
    const levels = samples.map(sample => sample.level)
    const insufficientData = samples.length < MIN_SAMPLES_FOR_SUMMARY

    return {
        total: samples.length,
        average: average(levels),
        mostFrequent: mostFrequentLevel(levels),
        betterDayTags: insufficientData ? [] : tagAssociations(samples),
        insufficientData,
    }
}

export interface DailyAverage {
    date: Date
    /** null cuando ese día no tiene registros: es un hueco, no un cero. */
    value: number | null
    count: number
}

/** Promedio por día dentro de un rango, con huecos para los días sin datos. */
export function dailyAverages(samples: MoodSample[], from: Date, to: Date): DailyAverage[] {
    const grouped = new Map<string, number[]>()
    for (const sample of samples) {
        const key = dayKey(sample.recordedAt)
        const levels = grouped.get(key) ?? []
        levels.push(sample.level)
        grouped.set(key, levels)
    }

    return eachDay(from, to).map(date => {
        const levels = grouped.get(dayKey(date)) ?? []
        return { date, value: average(levels), count: levels.length }
    })
}

/** Índice de promedios por día, para pintar el calendario (RF5). */
export function averagesByDay(samples: MoodSample[]): Map<string, { average: number; count: number }> {
    const grouped = new Map<string, number[]>()
    for (const sample of samples) {
        const key = dayKey(sample.recordedAt)
        const levels = grouped.get(key) ?? []
        levels.push(sample.level)
        grouped.set(key, levels)
    }

    const result = new Map<string, { average: number; count: number }>()
    for (const [key, levels] of grouped) {
        const value = average(levels)
        if (value !== null) result.set(key, { average: value, count: levels.length })
    }
    return result
}
