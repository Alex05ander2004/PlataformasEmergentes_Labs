import type { PinCredential } from "@/features/security/pin.crypto"
 
export type ThemePreference = "system" | "light" | "dark"
 
export interface ReminderConfig {
    enabled: boolean
    time: string
}
 
export const DEFAULT_REMINDER: ReminderConfig = { enabled: false, time: "21:00" }
 
export interface SettingsState {
    disclaimerAccepted: boolean
    reminder: ReminderConfig
    pin: PinCredential | null
    theme: ThemePreference
}
 
export const DEFAULT_SETTINGS: SettingsState = {
    disclaimerAccepted: false,
    reminder: DEFAULT_REMINDER,
    pin: null,
    theme: "system",
}
 
export interface SettingsApi extends SettingsState {
    loaded: boolean
    acceptDisclaimer: () => Promise<void>
    setReminder: (config: ReminderConfig) => Promise<void>
    setPin: (credential: PinCredential | null) => Promise<void>
    setTheme: (theme: ThemePreference) => Promise<void>
    reload: () => Promise<void>
}