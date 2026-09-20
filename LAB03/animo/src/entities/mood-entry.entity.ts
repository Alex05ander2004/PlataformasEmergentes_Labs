import { Column, Entity, Index } from "typeorm/browser"
import { BaseEntity } from "@/packages/sqlite/base/base.entity"

/** Nivel de ánimo (RF1). Obligatorio, de 1 a 5. */
export type MoodLevel = 1 | 2 | 3 | 4 | 5

/** RF2: límite de la nota libre, decisión de diseño del informe. */
export const NOTE_MAX_LENGTH = 500

@Entity({ name: "mood_entry" })
export class MoodEntry extends BaseEntity {

    @Index()
    @Column({
        name: "recorded_at",
        type: "datetime",
        nullable: false,
    })
    recordedAt!: Date

    @Column({
        name: "level",
        type: "integer",
        nullable: false,
    })
    level!: MoodLevel

    @Column({
        name: "note",
        type: "varchar",
        length: NOTE_MAX_LENGTH,
        nullable: true,
    })
    note!: string | null

    /**
     * RF3: etiquetas de actividad serializadas como JSON.
     * SQLite no tiene tipo arreglo y una tabla aparte no aporta al MVP,
     * porque las etiquetas salen de una lista cerrada.
     */
    @Column({
        name: "tags",
        type: "varchar",
        length: 255,
        nullable: false,
        default: "[]",
    })
    tagsRaw!: string
}
