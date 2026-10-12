/** Nivel de ánimo (RF1). Obligatorio, de 1 a 5. */
export type MoodLevel = 1 | 2 | 3 | 4 | 5

/** RF2: límite de la nota libre, decisión de diseño del informe. */
export const NOTE_MAX_LENGTH = 500

/**
 * Registro de ánimo guardado en SQLite nativo.
 *
 * RF3: las etiquetas de actividad viajan serializadas como JSON en `tagsRaw`;
 * SQLite no tiene tipo arreglo y una tabla aparte no aporta al MVP.
 */
export class MoodEntry {
    id!: string
    recordedAt!: Date
    level!: MoodLevel
    note!: string | null
    tagsRaw!: string
    createdAt!: Date
    updatedAt!: Date
}
