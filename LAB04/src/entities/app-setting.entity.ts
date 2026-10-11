import { Column, Entity, PrimaryColumn } from "typeorm/browser"
 
@Entity({ name: "app_setting" })
export class AppSetting {
 
    @PrimaryColumn({
        name: "key",
        type: "varchar",
        length: 64,
    })
    key!: string
 
    @Column({
        name: "value",
        type: "text",
        nullable: false,
    })
    value!: string
}
 
export const SETTING_KEYS = {
    disclaimerAccepted: "disclaimer.accepted",
    reminder: "reminder",
    pin: "security.pin",
    theme: "ui.theme",
} as const