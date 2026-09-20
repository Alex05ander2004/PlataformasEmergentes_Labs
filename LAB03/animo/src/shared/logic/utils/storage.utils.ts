import { GLOBAL_LOGGER } from "@/packages/logger/logger"

const OP = GLOBAL_LOGGER.child("[Storage]")

/**
 * Solicita almacenamiento persistente (RNF11).
 *
 * Por defecto el navegador guarda los datos en modo best-effort y puede
 * desalojarlos bajo presión de espacio; solo el modo persistente queda a
 * salvo de ese desalojo automático.
 */
export async function requestPersistentStorage(): Promise<boolean> {
    if (!navigator.storage?.persist) return false
    try {
        if (await navigator.storage.persisted()) return true
        const granted = await navigator.storage.persist()
        OP.info(`Almacenamiento persistente: ${granted ? "concedido" : "denegado"}`)
        return granted
    } catch (error) {
        OP.warn("No se pudo solicitar almacenamiento persistente", error)
        return false
    }
}

export async function isStoragePersisted(): Promise<boolean> {
    if (!navigator.storage?.persisted) return false
    try {
        return await navigator.storage.persisted()
    } catch {
        return false
    }
}

export interface StorageUsage {
    usageBytes: number
    quotaBytes: number
}

export async function estimateStorage(): Promise<StorageUsage | null> {
    if (!navigator.storage?.estimate) return null
    try {
        const { usage = 0, quota = 0 } = await navigator.storage.estimate()
        return { usageBytes: usage, quotaBytes: quota }
    } catch {
        return null
    }
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    const units = ["KB", "MB", "GB"]
    let value = bytes / 1024
    let unit = 0
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024
        unit++
    }
    return `${value.toFixed(1)} ${units[unit]}`
}

/**
 * RF14: borrado total. Elimina las tablas, las cachés del service worker y
 * cualquier resto en localForage, que es donde sql.js vuelca la base.
 */
export async function clearBrowserStorage(): Promise<void> {
    if ("caches" in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map(key => caches.delete(key)))
    }

    const { default: localForage } = await import("localforage")
    await localForage.clear()
}
