import { Column, Entity, Index } from "typeorm/browser"
import { BaseEntity } from "@/packages/sqlite/base/base.entity"
 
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
 
    @Column({
        name: "planned_seconds",
        type: "integer",
        nullable: false,
    })
    plannedSeconds!: number
 
    @Column({
        name: "elapsed_seconds",
        type: "integer",
        nullable: false,
        default: 0,
    })
    elapsedSeconds!: number
 
    @Column({
        name: "completed",
        type: "boolean",
        nullable: false,
        default: false,
    })
    completed!: boolean
}