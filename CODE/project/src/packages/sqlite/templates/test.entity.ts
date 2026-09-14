import { Entity, Column } from "typeorm/browser"
import { BaseEntity } from "../base/base.entity"

@Entity()
export class TestEntity extends BaseEntity {

    @Column({
        name: "name",
        type: "varchar",
        length: 100,
        nullable: false,
        unique: true,
    })
    name!: string

    @Column({
        name: "description",
        type: "varchar",
        length: 255,
        nullable: false,
    })
    description!: string

    @Column({
        name: "is_active",
        type: "boolean",
        nullable: false,
        default: true,
    })
    isActive!: boolean
}