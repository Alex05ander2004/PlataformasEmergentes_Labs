import { useCallback, useEffect, useReducer, useState } from "react"
import type { ReminderConfig } from "@/app/providers/settings.types"
import { nextOccurrence, shouldShowInAppNotice } from "./reminder.logic"

const NOTIFICATION_TITLE = "¿Cómo va tu día?"
const NOTIFICATION_BODY = "Tómate un momento para registrar cómo te sientes."

async function showNotification() {
    if (!("Notification" in window) || Notification.permission !== "granted") return

    // El service worker permite mostrar el aviso aunque la pestaña esté oculta.
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) {
        await registration.showNotification(NOTIFICATION_TITLE, {
            body: NOTIFICATION_BODY,
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            tag: "animo-daily-reminder",
        })
        return
    }
    new Notification(NOTIFICATION_TITLE, { body: NOTIFICATION_BODY })
}

/**
 * Recordatorio diario con las dos vías que no necesitan servidor (RF12):
 *
 * 1. Con la aplicación abierta, un temporizador dispara la notificación.
 * 2. Al abrirla, si la hora ya pasó y no hay registro del día, se muestra
 *    un aviso dentro de la propia interfaz.
 *
 * Programar una notificación con la aplicación cerrada no es posible sin
 * servidor: la API Notification Triggers fue abandonada y las notificaciones
 * push exigen un servicio de envío.
 */
export function useReminder(config: ReminderConfig, hasEntryToday: boolean) {
    const [dismissed, setDismissed] = useState(false)
    // La condición depende de la hora actual, así que se recalcula en cada
    // repintado provocado por el temporizador o por volver a primer plano.
    const [, recheck] = useReducer((tick: number) => tick + 1, 0)

    // Al volver del segundo plano el temporizador pudo haberse retrasado.
    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === "visible") recheck()
        }
        document.addEventListener("visibilitychange", onVisible)
        return () => document.removeEventListener("visibilitychange", onVisible)
    }, [])

    useEffect(() => {
        if (!config.enabled) return

        const target = nextOccurrence(config.time)
        if (!target) return

        const timer = window.setTimeout(() => {
            void showNotification()
            recheck()
        }, target.getTime() - Date.now())

        return () => window.clearTimeout(timer)
    }, [config.enabled, config.time])

    const showNotice =
        !dismissed && shouldShowInAppNotice(config.enabled, config.time, hasEntryToday)

    return {
        showNotice,
        dismissNotice: useCallback(() => setDismissed(true), []),
    }
}

/** Pide el permiso de notificaciones; devuelve true si quedó concedido. */
export async function requestNotificationPermission(): Promise<boolean> {
    if (!("Notification" in window)) return false
    if (Notification.permission === "granted") return true
    if (Notification.permission === "denied") return false
    const result = await Notification.requestPermission()
    return result === "granted"
}
