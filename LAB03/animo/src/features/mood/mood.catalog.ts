import type { MoodLevel } from "@/entities/mood-entry.entity"

export interface MoodDescriptor {
    level: MoodLevel
    /** Etiqueta de texto; nunca se omite (WCAG 1.4.1). */
    label: string
    /** Variable CSS con el color del nivel. */
    color: string
    /** Texto para lectores de pantalla. */
    description: string
}

/**
 * Tabla 2 del informe: cada nivel se identifica por color, forma y texto.
 *
 * La forma la aporta el rostro SVG de `MoodFace`, no un emoji: los emoji
 * cambian de dibujo en cada plataforma y algunos lectores de pantalla los
 * anuncian con nombres poco claros.
 */
export const MOOD_LEVELS: readonly MoodDescriptor[] = [
    { level: 1, label: "Muy mal", color: "var(--mood-1)", description: "Nivel 1 de 5, muy mal" },
    { level: 2, label: "Mal", color: "var(--mood-2)", description: "Nivel 2 de 5, mal" },
    { level: 3, label: "Regular", color: "var(--mood-3)", description: "Nivel 3 de 5, regular" },
    { level: 4, label: "Bien", color: "var(--mood-4)", description: "Nivel 4 de 5, bien" },
    { level: 5, label: "Muy bien", color: "var(--mood-5)", description: "Nivel 5 de 5, muy bien" },
] as const

export function moodOf(level: MoodLevel): MoodDescriptor {
    return MOOD_LEVELS[level - 1]
}

/** Redondea un promedio al nivel más cercano (RF5). */
export function roundToLevel(average: number): MoodLevel {
    const rounded = Math.round(average)
    return Math.min(5, Math.max(1, rounded)) as MoodLevel
}

/** RF3: lista predefinida de etiquetas de actividad. */
export const ACTIVITY_TAGS: readonly string[] = [
    "dormir",
    "trabajo",
    "estudio",
    "ejercicio",
    "familia",
    "amistades",
    "ocio",
    "alimentación",
] as const
