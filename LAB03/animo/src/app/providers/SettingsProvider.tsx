import { useCallback, useMemo, useState, type ReactNode } from "react"
import { SETTINGS_REPO } from "@/repositories/settings.repo.service"
import { SETTING_KEYS } from "@/entities/app-setting.entity"
import type { PinCredential } from "@/features/security/pin.crypto"
import { useOnStart } from "@/shared/logic/events/use-on-start.hook"
import { GLOBAL_LOGGER } from "@/packages/logger/logger"
import { SettingsContext } from "./settings.context"
import {
    DEFAULT_SETTINGS,
    type SettingsApi,
    type SettingsState,
    type ThemePreference,
} from "./settings.types"

const OP = GLOBAL_LOGGER.child("[SettingsProvider]")

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<SettingsState>(DEFAULT_SETTINGS)
    const [loaded, setLoaded] = useState(false)

    const reload = useCallback(async () => {
        try {
            const [disclaimerAccepted, reminder, pin, theme] = await Promise.all([
                SETTINGS_REPO.read(SETTING_KEYS.disclaimerAccepted, DEFAULT_SETTINGS.disclaimerAccepted),
                SETTINGS_REPO.read(SETTING_KEYS.reminder, DEFAULT_SETTINGS.reminder),
                SETTINGS_REPO.read<PinCredential | null>(SETTING_KEYS.pin, null),
                SETTINGS_REPO.read<ThemePreference>(SETTING_KEYS.theme, DEFAULT_SETTINGS.theme),
            ])
            setState({ disclaimerAccepted, reminder, pin, theme })
        } catch (error) {
            OP.error("No se pudieron leer los ajustes", error)
        } finally {
            setLoaded(true)
        }
    }, [])

    useOnStart(SETTINGS_REPO, () => {
        void reload()
    })

    /** Escribe en la base y refleja el cambio en memoria sin releer todo. */
    const persist = useCallback(
        async <K extends keyof SettingsState>(key: string, field: K, value: SettingsState[K]) => {
            await SETTINGS_REPO.write(key, value)
            setState(current => ({ ...current, [field]: value }))
        },
        [],
    )

    const api = useMemo<SettingsApi>(
        () => ({
            ...state,
            loaded,
            acceptDisclaimer: () => persist(SETTING_KEYS.disclaimerAccepted, "disclaimerAccepted", true),
            setReminder: config => persist(SETTING_KEYS.reminder, "reminder", config),
            setPin: credential => persist(SETTING_KEYS.pin, "pin", credential),
            setTheme: theme => persist(SETTING_KEYS.theme, "theme", theme),
            reload,
        }),
        [state, loaded, persist, reload],
    )

    return <SettingsContext value={api}>{children}</SettingsContext>
}
