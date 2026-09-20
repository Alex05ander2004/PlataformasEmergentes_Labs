import { describe, expect, it } from "vitest"
import { nextOccurrence, parseTime, shouldShowInAppNotice, todayAt } from "./reminder.logic"

describe("parseTime", () => {
    it("acepta horas válidas", () => {
        expect(parseTime("21:30")).toBe(21 * 60 + 30)
        expect(parseTime("00:00")).toBe(0)
    })

    it("rechaza valores fuera de rango o mal formados", () => {
        expect(parseTime("24:00")).toBeNull()
        expect(parseTime("12:60")).toBeNull()
        expect(parseTime("no es una hora")).toBeNull()
    })
})

describe("nextOccurrence", () => {
    it("usa hoy si la hora todavía no ha pasado", () => {
        const now = new Date(2026, 8, 20, 10, 0, 0)
        expect(nextOccurrence("21:00", now)).toEqual(new Date(2026, 8, 20, 21, 0, 0, 0))
    })

    it("salta a mañana si la hora ya pasó", () => {
        const now = new Date(2026, 8, 20, 22, 0, 0)
        expect(nextOccurrence("21:00", now)).toEqual(new Date(2026, 8, 21, 21, 0, 0, 0))
    })

    it("trata la hora exacta como ya pasada, para no repetir el aviso", () => {
        const now = new Date(2026, 8, 20, 21, 0, 0)
        expect(nextOccurrence("21:00", now)?.getDate()).toBe(21)
    })
})

describe("shouldShowInAppNotice", () => {
    const now = new Date(2026, 8, 20, 22, 0, 0)

    it("se muestra si la hora pasó y no hay registro del día", () => {
        expect(shouldShowInAppNotice(true, "21:00", false, now)).toBe(true)
    })

    it("no se muestra si ya hay un registro hoy", () => {
        expect(shouldShowInAppNotice(true, "21:00", true, now)).toBe(false)
    })

    it("no se muestra antes de la hora configurada", () => {
        expect(shouldShowInAppNotice(true, "23:00", false, now)).toBe(false)
    })

    it("no se muestra con el recordatorio desactivado", () => {
        expect(shouldShowInAppNotice(false, "21:00", false, now)).toBe(false)
    })
})

describe("todayAt", () => {
    it("conserva el día y pone los segundos a cero", () => {
        const result = todayAt("07:05", new Date(2026, 8, 20, 18, 42, 31))
        expect(result).toEqual(new Date(2026, 8, 20, 7, 5, 0, 0))
    })
})
