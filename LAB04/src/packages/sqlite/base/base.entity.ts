import { CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm/browser"
 
export class BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string
 
    @CreateDateColumn()
    createdAt!: Date;
 
    @UpdateDateColumn()
    updatedAt!: Date;
}