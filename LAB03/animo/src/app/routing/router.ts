import { useCallback, useSyncExternalStore } from "react"

/**
 * Rutas por fragmento (#/ruta).
 *
 * Se usa el hash en lugar de la History API por dos razones: el WebView de
 * Capacitor sirve la aplicación desde un origen local sin servidor que
 * reescriba rutas, y el botón físico de retroceso de Android recorre el
 * historial de hashes sin configuración adicional.
 */

export const ROUTES = ["today", "history", "stats", "breathe", "settings"] as const
export type RouteId = (typeof ROUTES)[number]

const DEFAULT_ROUTE: RouteId = "today"

function parse(hash: string): RouteId {
    const candidate = hash.replace(/^#\/?/, "").split("/")[0]
    return (ROUTES as readonly string[]).includes(candidate) ? (candidate as RouteId) : DEFAULT_ROUTE
}

function subscribe(onChange: () => void): () => void {
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
}

export function useRoute(): [RouteId, (route: RouteId) => void] {
    const route = useSyncExternalStore(
        subscribe,
        () => parse(window.location.hash),
        () => DEFAULT_ROUTE,
    )

    const navigate = useCallback((next: RouteId) => {
        if (parse(window.location.hash) === next) return
        window.location.hash = `#/${next}`
    }, [])

    return [route, navigate]
}
