import { useColorScheme } from "react-native"
import { useSettings } from "@/app/providers/settings.context"
import type { ThemePreference } from "@/app/providers/settings.types"

/**
 * Tokens de diseño nativos.
 *
 * Equivale a tokens.css de la versión web: paleta «Mental Health App»,
 * azul de confianza como primario y ámbar como acento.
 */

export interface ThemeColors {
    primary: string
    primaryStrong: string
    primarySoft: string
    primaryInk: string
    accent: string
    accentSoft: string
    danger: string
    dangerSoft: string
    dangerInk: string
    bg: string
    bgElevated: string
    bgSunken: string
    surfaceHover: string
    text: string
    textStrong: string
    textMuted: string
    border: string
    borderStrong: string
    mood1: string
    mood2: string
    mood3: string
    mood4: string
    mood5: string
    mood1Ink: string
    mood2Ink: string
    mood3Ink: string
    mood4Ink: string
    mood5Ink: string
    moodEmpty: string
    breathInhale: string
    breathHold: string
    breathExhale: string
}

export const light: ThemeColors = {
    primary: "#2563eb",
    primaryStrong: "#1d4ed8",
    primarySoft: "#dbeafe",
    primaryInk: "#ffffff",
    accent: "#c2410c",
    accentSoft: "#ffedd5",
    danger: "#b91c1c",
    dangerSoft: "#fee2e2",
    dangerInk: "#ffffff",
    bg: "#f8fafc",
    bgElevated: "#ffffff",
    bgSunken: "#eef2f7",
    surfaceHover: "#f1f5f9",
    text: "#1e293b",
    textStrong: "#0f172a",
    textMuted: "#475569",
    border: "#dbe2ea",
    borderStrong: "#cbd5e1",
    mood1: "#3e4c7e",
    mood2: "#3b6b96",
    mood3: "#4a9d9a",
    mood4: "#d08a1f",
    mood5: "#e0a93c",
    mood1Ink: "#ffffff",
    mood2Ink: "#ffffff",
    mood3Ink: "#062523",
    mood4Ink: "#3d2c05",
    mood5Ink: "#3d2c05",
    moodEmpty: "#e2e8f0",
    breathInhale: "#2563eb",
    breathHold: "#6d28d9",
    breathExhale: "#0f766e",
}

export const dark: ThemeColors = {
    primary: "#60a5fa",
    primaryStrong: "#93c5fd",
    primarySoft: "#1e3a5f",
    primaryInk: "#0b1220",
    accent: "#fb923c",
    accentSoft: "#422006",
    danger: "#f87171",
    dangerSoft: "#450a0a",
    dangerInk: "#1a0606",
    bg: "#0f172a",
    bgElevated: "#1a2336",
    bgSunken: "#0b1220",
    surfaceHover: "#223049",
    text: "#e2e8f0",
    textStrong: "#f8fafc",
    textMuted: "#a8b6c9",
    border: "#2b3a52",
    borderStrong: "#3b4d68",
    mood1: "#7d8bc4",
    mood2: "#6ea8dd",
    mood3: "#57c2bd",
    mood4: "#e8b45a",
    mood5: "#f5cf7a",
    mood1Ink: "#0b1220",
    mood2Ink: "#0b1220",
    mood3Ink: "#0b1220",
    mood4Ink: "#1c1207",
    mood5Ink: "#1c1207",
    moodEmpty: "#24324a",
    breathInhale: "#60a5fa",
    breathHold: "#a78bfa",
    breathExhale: "#5eead4",
}

export type ResolvedTheme = "light" | "dark"

export function resolveTheme(
    preference: ThemePreference,
    systemScheme: "light" | "dark" | null | undefined,
): ResolvedTheme {
    if (preference === "system") return systemScheme === "dark" ? "dark" : "light"
    return preference
}

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
} as const

export const radius = {
    sm: 8,
    md: 14,
    lg: 20,
    full: 999,
} as const

export const fontSize = {
    xs: 13,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    xxxl: 34,
} as const

/** Objetivo táctil mínimo (equivale a --touch-target). */
export const TOUCH_TARGET = 44

/** Colores del tema activo según ajuste + esquema del sistema. */
export function useColors(): ThemeColors {
    const { theme } = useSettings()
    const system = useColorScheme()
    return resolveTheme(theme, system) === "dark" ? dark : light
}

export function useIsDark(): boolean {
    const { theme } = useSettings()
    const system = useColorScheme()
    return resolveTheme(theme, system) === "dark"
}
