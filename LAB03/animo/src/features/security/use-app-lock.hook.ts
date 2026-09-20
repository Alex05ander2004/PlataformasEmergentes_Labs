import { useCallback, useEffect, useRef, useState } from "react"
import type { PinCredential } from "./pin.crypto"

/** Inactividad en segundo plano tras la cual se vuelve a pedir el PIN. */
const IDLE_TIMEOUT_MS = 60_000

/**
 * RF13: la aplicación se bloquea al abrirla y al volver de segundo plano
 * después de un rato. Volver enseguida, por ejemplo tras atender una
 * notificación, no obliga a teclear el PIN otra vez.
 *
 * El estado que se guarda es «esta sesión está desbloqueada», no «está
 * bloqueada»: así el bloqueo es el valor por defecto y aparece en cuanto
 * hay un PIN configurado, sin necesidad de un efecto que lo active.
 */
export function useAppLock(credential: PinCredential | null) {
    const [unlocked, setUnlocked] = useState(false)
    const hiddenSince = useRef<number | null>(null)

    useEffect(() => {
        if (!credential) return

        const onVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                hiddenSince.current = Date.now()
                return
            }

            const since = hiddenSince.current
            hiddenSince.current = null
            if (since !== null && Date.now() - since >= IDLE_TIMEOUT_MS) {
                setUnlocked(false)
            }
        }

        document.addEventListener("visibilitychange", onVisibilityChange)
        return () => document.removeEventListener("visibilitychange", onVisibilityChange)
    }, [credential])

    return {
        locked: credential !== null && !unlocked,
        unlock: useCallback(() => setUnlocked(true), []),
        lock: useCallback(() => setUnlocked(false), []),
    }
}
