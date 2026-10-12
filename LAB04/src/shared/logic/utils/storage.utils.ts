/**
 * Utilidades de almacenamiento, versión nativa.
 *
 * En Android la base SQLite del dispositivo ya es persistente: no hay
 * un modo best-effort que el sistema pueda desalojar como en el navegador,
 * así que las funciones de solicitud y comprobación resuelven directamente.
 */

export async function requestPersistentStorage(): Promise<boolean> {
    return true
}

export async function isStoragePersisted(): Promise<boolean> {
    return true
}

export interface StorageUsage {
    usageBytes: number
    quotaBytes: number
}

/** Sin estimación en nativo: la interfaz muestra solo el número de registros. */
export async function estimateStorage(): Promise<StorageUsage | null> {
    return null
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
