import type { BreathingTechniqueId } from "@/entities/breathing-session.entity"

export type BreathingPhaseKind = "inhale" | "hold" | "exhale"

export interface BreathingPhase {
    kind: BreathingPhaseKind
    /** Duración en segundos. */
    seconds: number
    /** Instrucción mostrada durante la fase (RF9). */
    label: string
    /**
     * Escala del círculo al terminar la fase. La animación interpola desde
     * la escala de la fase anterior, así que una retención mantiene el tamaño.
     */
    scale: number
}

export interface BreathingTechnique {
    id: BreathingTechniqueId
    name: string
    summary: string
    /** Fuente del patrón, para citarla en la interfaz. */
    source: string
    phases: BreathingPhase[]
}

/** Duración por fase de la respiración cuadrada, ajustable entre 3 y 6 s. */
export const BOX_SECONDS_MIN = 3
export const BOX_SECONDS_MAX = 6
export const BOX_SECONDS_DEFAULT = 4

export function boxBreathing(secondsPerPhase: number = BOX_SECONDS_DEFAULT): BreathingTechnique {
    const s = Math.min(BOX_SECONDS_MAX, Math.max(BOX_SECONDS_MIN, Math.round(secondsPerPhase)))
    return {
        id: "box",
        name: "Respiración cuadrada",
        summary: `Inhalar, sostener, exhalar y sostener, ${s} s cada fase.`,
        source: "Patrón descrito por Yilmaz Balban et al. (2023).",
        phases: [
            { kind: "inhale", seconds: s, label: "Inhala", scale: 1 },
            { kind: "hold", seconds: s, label: "Sostén", scale: 1 },
            { kind: "exhale", seconds: s, label: "Exhala", scale: 0.55 },
            { kind: "hold", seconds: s, label: "Sostén", scale: 0.55 },
        ],
    }
}

/**
 * Suspiro cíclico. El estudio describe el patrón pero no fija los segundos;
 * 4 + 2 + 8 es una decisión de diseño documentada en el informe.
 */
export function cyclicSighing(): BreathingTechnique {
    return {
        id: "cyclic-sigh",
        name: "Suspiro cíclico",
        summary: "Inhalar 4 s, una segunda inhalación breve de 2 s y exhalar 8 s.",
        source: "Patrón descrito por Yilmaz Balban et al. (2023).",
        phases: [
            { kind: "inhale", seconds: 4, label: "Inhala por la nariz", scale: 0.85 },
            { kind: "inhale", seconds: 2, label: "Inhala un poco más", scale: 1 },
            { kind: "exhale", seconds: 8, label: "Exhala lento", scale: 0.5 },
        ],
    }
}

/** RF10: duraciones ofrecidas, en segundos. */
export const SESSION_DURATIONS = [60, 180, 300] as const
export type SessionDuration = (typeof SESSION_DURATIONS)[number]

export function cycleSeconds(technique: BreathingTechnique): number {
    return technique.phases.reduce((total, phase) => total + phase.seconds, 0)
}

/** RF10: número entero de ciclos que caben en la duración elegida. */
export function cycleCount(technique: BreathingTechnique, totalSeconds: number): number {
    return Math.max(1, Math.floor(totalSeconds / cycleSeconds(technique)))
}

export function techniqueName(id: BreathingTechniqueId): string {
    return id === "box" ? "Respiración cuadrada" : "Suspiro cíclico"
}
