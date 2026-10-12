/**
 * Almacén clave-valor para ajustes (RF12–RF15).
 *
 * Versión nativa: entidad plana, sin decoradores de TypeORM.
 */
export class AppSetting {
    key!: string

    /** Valor serializado como JSON. */
    value!: string
}

/** Claves conocidas del almacén de ajustes. */
export const SETTING_KEYS = {
    /** RF15: aviso inicial aceptado. */
    disclaimerAccepted: "disclaimer.accepted",
    /** RF12: configuración del recordatorio diario. */
    reminder: "reminder",
    /** RF13: credencial derivada del PIN. */
    pin: "security.pin",
    /** Preferencia de tema. */
    theme: "ui.theme",
} as const
