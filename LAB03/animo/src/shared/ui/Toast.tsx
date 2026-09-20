import { useCallback, useMemo, useRef, useState, type ReactNode } from "react"
import { ToastContext, type ToastApi } from "./toast.context"
import styles from "./Feedback.module.css"

interface ToastItem {
    id: number
    message: string
    tone: "default" | "danger"
}

const TOAST_MS = 3500

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([])
    const nextId = useRef(0)

    const push = useCallback((message: string, tone: ToastItem["tone"]) => {
        const id = nextId.current++
        setToasts(current => [...current, { id, message, tone }])
        window.setTimeout(() => {
            setToasts(current => current.filter(toast => toast.id !== id))
        }, TOAST_MS)
    }, [])

    const api = useMemo<ToastApi>(
        () => ({
            notify: message => push(message, "default"),
            notifyError: message => push(message, "danger"),
        }),
        [push],
    )

    return (
        <ToastContext value={api}>
            {children}
            {/*
              * `role="status"` con `aria-live="polite"` anuncia el mensaje sin
              * interrumpir lo que el lector de pantalla esté leyendo.
              */}
            <div className={styles.toastLayer} role="status" aria-live="polite">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={[styles.toast, toast.tone === "danger" && styles.toastDanger]
                            .filter(Boolean)
                            .join(" ")}
                    >
                        {toast.message}
                    </div>
                ))}
            </div>
        </ToastContext>
    )
}
