import { Column, Entity, PrimaryColumn } from "typeorm/browser"

/**
 * Almacén clave-valor para ajustes (RF12–RF15).
 *
 * No extiende BaseEntity porque la clave es el propio nombre del ajuste:
 * un id generado obligaría a buscar por columna secundaria para leer un valor.
 */
@Entity({ name: "app_setting" })
export class AppSetting {

    @PrimaryColumn({
        name: "key",
        type: "varchar",
        length: 64,
    })
    key!: string

    /** Valor serializado como JSON. */
    @Column({
        name: "value",
        type: "text",
        nullable: false,
    })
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
