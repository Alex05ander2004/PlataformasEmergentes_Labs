import { useCallback, useEffect, useState } from "react"
import { BackHandler } from "react-native"

/**
 * Rutas de pestañas con historial propio.
 *
 * En nativo no existe la URL con hash de la versión web: se mantiene una
 * pila de rutas y el botón físico de retroceso de Android la recorre, con
 * el mismo comportamiento que tenía el historial de hashes en el navegador.
 */

export const ROUTES = ["today", "history", "stats", "breathe", "settings"] as const
export type RouteId = (typeof ROUTES)[number]

const DEFAULT_ROUTE: RouteId = "today"

export function useRoute(): [RouteId, (route: RouteId) => void] {
    const [history, setHistory] = useState<RouteId[]>([DEFAULT_ROUTE])
    const route = history[history.length - 1]

    const navigate = useCallback((next: RouteId) => {
        setHistory(current =>
            current[current.length - 1] === next ? current : [...current, next],
        )
    }, [])

    useEffect(() => {
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            if (history.length <= 1) return false
            setHistory(current => current.slice(0, -1))
            return true
        })
        return () => subscription.remove()
    }, [history.length])

    return [route, navigate]
}
