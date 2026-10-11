import type { MoodLevel } from "@/entities/mood-entry.entity"
 
export interface MoodDescriptor {
    level: MoodLevel
    label: string
    color: string
    description: string
}
 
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
 
export function roundToLevel(average: number): MoodLevel {
    const rounded = Math.round(average)
    return Math.min(5, Math.max(1, rounded)) as MoodLevel
}
 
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