import { describe, expect, it } from "vitest"
import type { MoodSample } from "./stats.logic"
import {
    average,
    dailyAverages,
    mostFrequentLevel,
    summarize,
    tagAssociations,
} from "./stats.logic"

function sample(day: string, level: 1 | 2 | 3 | 4 | 5, tags: string[] = []): MoodSample {
    const [year, month, date] = day.split("-").map(Number)
    return { recordedAt: new Date(year, month - 1, date, 12, 0, 0), level, tags }
}

describe("average", () => {
    it("devuelve null sin datos, en lugar de cero", () => {
        expect(average([])).toBeNull()
    })

    it("calcula la media aritmética", () => {
        expect(average([1, 2, 3, 4])).toBe(2.5)
    })
})

describe("mostFrequentLevel", () => {
    it("devuelve la moda", () => {
        expect(mostFrequentLevel([2, 4, 4, 1])).toBe(4)
    })

    it("ante un empate elige el nivel más alto", () => {
        expect(mostFrequentLevel([2, 2, 5, 5])).toBe(5)
    })

    it("devuelve null sin datos", () => {
        expect(mostFrequentLevel([])).toBeNull()
    })
})

describe("tagAssociations", () => {
    it("ignora las etiquetas con menos de tres registros", () => {
        const samples = [
            sample("2026-09-01", 5, ["ejercicio"]),
            sample("2026-09-02", 5, ["ejercicio"]),
            sample("2026-09-03", 1),
            sample("2026-09-04", 1),
        ]
        expect(tagAssociations(samples)).toEqual([])
    })

    it("solo incluye etiquetas por encima del promedio general", () => {
        const samples = [
            sample("2026-09-01", 5, ["ejercicio"]),
            sample("2026-09-02", 5, ["ejercicio"]),
            sample("2026-09-03", 4, ["ejercicio"]),
            sample("2026-09-04", 1, ["trabajo"]),
            sample("2026-09-05", 1, ["trabajo"]),
            sample("2026-09-06", 2, ["trabajo"]),
        ]

        const result = tagAssociations(samples)
        expect(result).toHaveLength(1)
        expect(result[0].tag).toBe("ejercicio")
        expect(result[0].difference).toBeGreaterThan(0)
    })

    it("devuelve como mucho tres etiquetas, ordenadas por diferencia", () => {
        // Promedio general 2.8: superan la media las etiquetas c, d y e.
        const levels: Record<string, 1 | 3 | 4 | 5> = { a: 1, b: 1, c: 3, d: 4, e: 5 }
        const samples = Object.entries(levels).flatMap(([tag, level]) =>
            Array.from({ length: 3 }, () => sample("2026-09-01", level, [tag])),
        )

        const result = tagAssociations(samples)
        expect(result).toHaveLength(3)
        expect(result.map(item => item.tag)).toEqual(["e", "d", "c"])
    })
})

describe("summarize", () => {
    it("marca datos insuficientes por debajo de siete registros", () => {
        const samples = Array.from({ length: 6 }, () => sample("2026-09-01", 3))
        const result = summarize(samples)

        expect(result.insufficientData).toBe(true)
        expect(result.betterDayTags).toEqual([])
    })

    it("resume el período cuando hay suficientes registros", () => {
        const samples = Array.from({ length: 7 }, () => sample("2026-09-01", 4, ["ocio"]))
        const result = summarize(samples)

        expect(result.insufficientData).toBe(false)
        expect(result.total).toBe(7)
        expect(result.average).toBe(4)
        expect(result.mostFrequent).toBe(4)
    })
})

describe("dailyAverages", () => {
    it("deja huecos en los días sin registros", () => {
        const samples = [sample("2026-09-01", 4), sample("2026-09-03", 2)]
        const series = dailyAverages(samples, new Date(2026, 8, 1), new Date(2026, 8, 3))

        expect(series).toHaveLength(3)
        expect(series[0].value).toBe(4)
        expect(series[1].value).toBeNull()
        expect(series[1].count).toBe(0)
        expect(series[2].value).toBe(2)
    })

    it("promedia los registros del mismo día", () => {
        const samples = [sample("2026-09-01", 5), sample("2026-09-01", 1)]
        const series = dailyAverages(samples, new Date(2026, 8, 1), new Date(2026, 8, 1))

        expect(series[0].value).toBe(3)
        expect(series[0].count).toBe(2)
    })
})
