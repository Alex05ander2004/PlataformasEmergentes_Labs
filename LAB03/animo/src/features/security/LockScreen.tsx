import { useEffect, useRef, useState } from "react"
import { Delete, Lock } from "lucide-react"
import { Button } from "@/shared/ui/Button"
import {
    FREE_ATTEMPTS,
    lockoutMs,
    PIN_MAX_LENGTH,
    PIN_MIN_LENGTH,
    verifyPin,
    type PinCredential,
} from "./pin.crypto"
import styles from "./LockScreen.module.css"

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"]

interface LockScreenProps {
    credential: PinCredential
    onUnlock: () => void
}

/** RF13: pantalla de bloqueo con espera creciente tras intentos fallidos. */
export function LockScreen({ credential, onUnlock }: LockScreenProps) {
    const [pin, setPin] = useState("")
    /** Copia del PIN accesible dentro del mismo ciclo de renderizado. */
    const pinRef = useRef("")
    const [failures, setFailures] = useState(0)
    const [error, setError] = useState<string | null>(null)
    const [checking, setChecking] = useState(false)
    const [waitUntil, setWaitUntil] = useState(0)
    const [secondsLeft, setSecondsLeft] = useState(0)

    // Cuenta atrás visible mientras dura la espera.
    useEffect(() => {
        if (waitUntil === 0) return

        const update = () => {
            const remaining = Math.max(0, Math.ceil((waitUntil - Date.now()) / 1000))
            setSecondsLeft(remaining)
            if (remaining === 0) setWaitUntil(0)
        }

        update()
        const timer = window.setInterval(update, 500)
        return () => window.clearInterval(timer)
    }, [waitUntil])

    const locked = secondsLeft > 0

    const submit = async (candidate: string) => {
        setChecking(true)
        try {
            if (await verifyPin(candidate, credential)) {
                onUnlock()
                return
            }

            const attempts = failures + 1
            setFailures(attempts)
            setDigits("")

            const wait = lockoutMs(attempts)
            if (wait > 0) {
                setWaitUntil(Date.now() + wait)
                setError("Demasiados intentos. Espera antes de volver a probar.")
            } else {
                const left = FREE_ATTEMPTS - attempts
                setError(`PIN incorrecto. Te ${left === 1 ? "queda" : "quedan"} ${left} ${left === 1 ? "intento" : "intentos"}.`)
            }
        } finally {
            setChecking(false)
        }
    }

    /** Escribe los dígitos y refleja el resultado en el estado. */
    const setDigits = (next: string) => {
        pinRef.current = next
        setPin(next)
    }

    const press = (key: string) => {
        if (locked || checking) return
        setError(null)
        // El valor se lee de la referencia y no del estado: dos pulsaciones
        // muy seguidas caen en el mismo ciclo de renderizado, y leer `pin`
        // del cierre haría que la segunda perdiera el dígito de la primera.
        const next = `${pinRef.current}${key}`.slice(0, PIN_MAX_LENGTH)
        setDigits(next)
        if (next.length === PIN_MAX_LENGTH) void submit(next)
    }

    return (
        <div className={styles.screen}>
            <div className={styles.content}>
                <span className={styles.icon}>
                    <Lock size={26} aria-hidden="true" />
                </span>
                <h1 className={styles.title}>Introduce tu PIN</h1>
                <p className={styles.subtitle}>
                    Entre {PIN_MIN_LENGTH} y {PIN_MAX_LENGTH} dígitos.
                </p>

                <div className={styles.dots} role="status" aria-label={`${pin.length} dígitos introducidos`}>
                    {Array.from({ length: PIN_MAX_LENGTH }, (_, index) => (
                        <span
                            key={index}
                            className={[styles.dot, index < pin.length && styles.dotFilled]
                                .filter(Boolean)
                                .join(" ")}
                        />
                    ))}
                </div>

                <p className={styles.message} role="alert">
                    {locked ? `Espera ${secondsLeft} s` : error}
                </p>

                <div className={styles.keypad}>
                    {KEYS.map(key => (
                        <button
                            key={key}
                            type="button"
                            className={styles.key}
                            disabled={locked || checking}
                            onClick={() => press(key)}
                        >
                            {key}
                        </button>
                    ))}

                    <button
                        type="button"
                        className={styles.keyGhost}
                        disabled={locked || checking || pin.length === 0}
                        aria-label="Borrar último dígito"
                        onClick={() => setDigits(pinRef.current.slice(0, -1))}
                    >
                        <Delete size={22} aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        className={styles.key}
                        disabled={locked || checking}
                        onClick={() => press("0")}
                    >
                        0
                    </button>

                    <Button
                        className={styles.confirm}
                        disabled={locked || pin.length < PIN_MIN_LENGTH}
                        loading={checking}
                        onClick={() => void submit(pin)}
                    >
                        Entrar
                    </Button>
                </div>
            </div>
        </div>
    )
}
