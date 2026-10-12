/** Técnicas incluidas en el MVP (tabla 5 del informe). */
export type BreathingTechniqueId = "box" | "cyclic-sigh"

/** Sesión de respiración guiada guardada en SQLite nativo. */
export class BreathingSession {
    id!: string
    startedAt!: Date
    technique!: BreathingTechniqueId
    /** RF10: duración planificada en segundos (60, 180 o 300). */
    plannedSeconds!: number
    /** Segundos realmente transcurridos, medidos con marcas de tiempo. */
    elapsedSeconds!: number
    /** RF11: solo las sesiones completadas se muestran en el historial. */
    completed!: boolean
    createdAt!: Date
    updatedAt!: Date
}
