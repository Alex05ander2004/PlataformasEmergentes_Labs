import { createContext, useContext } from "react"
import type { SettingsApi } from "./settings.types"
 
export const SettingsContext = createContext<SettingsApi | null>(null)
 
export function useSettings(): SettingsApi {
    const context = useContext(SettingsContext)
    if (!context) {
        throw new Error("useSettings debe usarse dentro de SettingsProvider")
    }
    return context
}