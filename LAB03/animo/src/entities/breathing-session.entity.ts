import { Column, Entity, Index } from "typeorm/browser"
import { BaseEntity } from "@/packages/sqlite/base/base.entity"

/** Técnicas incluidas en el MVP (tabla 5 del informe). */
export type BreathingTechniqueId = "box" | "cyclic-sigh"

@Entity({ name: "breathing_session" })
export class BreathingSession extends BaseEntity {

    @Index()
    @Column({
        name: "started_at",
        type: "datetime",
        nullable: false,
    })
    startedAt!: Date

    @Column({
        name: "technique",
        type: "varchar",
        length: 32,
        nullable: false,
    })
    technique!: BreathingTechniqueId

    /** RF10: duración planificada en segundos (60, 180 o 300). */
    @Column({
        name: "planned_seconds",
        type: "integer",
        nullable: false,
    })
    plannedSeconds!: number

    /** Segundos realmente transcurridos, medidos con marcas de tiempo. */
    @Column({
        name: "elapsed_seconds",
        type: "integer",
        nullable: false,
        default: 0,
    })
    elapsedSeconds!: number

    /** RF11: solo las sesiones completadas se muestran en el historial. */
    @Column({
        name: "completed",
        type: "boolean",
        nullable: false,
        default: false,
    })
    completed!: boolean
}
