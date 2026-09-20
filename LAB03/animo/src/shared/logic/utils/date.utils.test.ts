import { describe, expect, it } from "vitest"
import { dayKey, eachDay, endOfMonth, formatDuration, weekdayIndex } from "./date.utils"

describe("dayKey", () => {
    it("usa la fecha local y rellena con ceros", () => {
        expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05")
    })

    it("agrupa por el día que vive la persona, no por UTC", () => {
        // Un registro de las 23:30 pertenece a ese día aunque en UTC sea otro.
        const late = new Date(2026, 8, 20, 23, 30)
        expect(dayKey(late)).toBe("2026-09-20")
    })
})

describe("eachDay", () => {
    it("incluye ambos extremos", () => {
        const days = eachDay(new Date(2026, 8, 1), new Date(2026, 8, 3))
        expect(days.map(dayKey)).toEqual(["2026-09-01", "2026-09-02", "2026-09-03"])
    })

    it("cruza el cambio de mes", () => {
        const days = eachDay(new Date(2026, 8, 29), new Date(2026, 9, 1))
        expect(days).toHaveLength(3)
    })
})

describe("weekdayIndex", () => {
    it("coloca el lunes en la primera columna", () => {
        expect(weekdayIndex(new Date(2026, 8, 21))).toBe(0) // lunes
        expect(weekdayIndex(new Date(2026, 8, 20))).toBe(6) // domingo
    })
})

describe("endOfMonth", () => {
    it("devuelve el último día del mes", () => {
        expect(endOfMonth(new Date(2026, 1, 10)).getDate()).toBe(28)
        expect(endOfMonth(new Date(2026, 8, 10)).getDate()).toBe(30)
    })
})

describe("formatDuration", () => {
    it("usa el formato mm:ss", () => {
        expect(formatDuration(0)).toBe("0:00")
        expect(formatDuration(65)).toBe("1:05")
        expect(formatDuration(300)).toBe("5:00")
    })

    it("no muestra tiempos negativos", () => {
        expect(formatDuration(-4)).toBe("0:00")
    })
})
