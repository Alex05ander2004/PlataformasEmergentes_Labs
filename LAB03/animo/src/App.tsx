import { useEffect, useState } from "react"
import { Lock } from "lucide-react"
import { SQLITE_SERVICE } from "@/packages/sqlite/sqlite.service"
import { useOnStart } from "@/shared/logic/events/use-on-start.hook"
import { MoodProvider } from "./app/providers/MoodProvider"
import { SettingsProvider } from "./app/providers/SettingsProvider"
import { useSettings } from "./app/providers/settings.context"
import { useAppliedTheme } from "./app/theme/use-applied-theme.hook"
import { useRoute, type RouteId } from "./app/routing/router"
import { AppShell } from "./app/AppShell"
import { SplashScreen } from "./app/SplashScreen"
import { DisclaimerScreen } from "./features/onboarding/DisclaimerScreen"
import { LockScreen } from "./features/security/LockScreen"
import { useAppLock } from "./features/security/use-app-lock.hook"
import { TodayScreen } from "./features/mood/TodayScreen"
import { HistoryScreen } from "./features/stats/HistoryScreen"
import { StatsScreen } from "./features/stats/StatsScreen"
import { BreatheScreen } from "./features/breathing/BreatheScreen"
import { SettingsScreen } from "./features/settings/SettingsScreen"
import { Button } from "./shared/ui/Button"
import { ToastProvider } from "./shared/ui/Toast"
import { formatDayLong } from "./shared/logic/utils/date.utils"
import { requestPersistentStorage } from "./shared/logic/utils/storage.utils"

const TITLES: Record<RouteId, { title: string; subtitle?: string }> = {
    today: { title: "Hoy" },
    history: { title: "Historial", subtitle: "Calendario y registros guardados" },
    stats: { title: "Resumen", subtitle: "Tu evolución en cifras" },
    breathe: { title: "Respirar", subtitle: "Ejercicios de respiración guiada" },
    settings: { title: "Ajustes" },
}

export default function App() {
    return (
        <SettingsProvider>
            <ToastProvider>
                <MoodProvider>
                    <AppRoot />
                </MoodProvider>
            </ToastProvider>
        </SettingsProvider>
    )
}

function AppRoot() {
    const { loaded, disclaimerAccepted, acceptDisclaimer, pin, theme } = useSettings()
    const [databaseReady, setDatabaseReady] = useState(() => SQLITE_SERVICE.isReady())
    const [route, navigate] = useRoute()
    const { locked, unlock, lock } = useAppLock(pin)

    useAppliedTheme(theme)

    useOnStart(SQLITE_SERVICE, () => setDatabaseReady(true))

    // RNF11: se pide almacenamiento persistente en cuanto la aplicación arranca.
    useEffect(() => {
        void requestPersistentStorage()
    }, [])

    if (!databaseReady || !loaded) {
        return <SplashScreen />
    }

    // RF15: el aviso inicial se acepta antes de ver ninguna otra pantalla.
    if (!disclaimerAccepted) {
        return <DisclaimerScreen onAccept={acceptDisclaimer} />
    }

    if (locked && pin) {
        return <LockScreen credential={pin} onUnlock={unlock} />
    }

    const { title, subtitle } = TITLES[route]

    return (
        <AppShell
            route={route}
            onNavigate={navigate}
            title={route === "today" ? formatDayLong(new Date()) : title}
            subtitle={route === "today" ? "¿Cómo te encuentras?" : subtitle}
            headerAction={
                pin ? (
                    <Button variant="ghost" iconOnly aria-label="Bloquear aplicación" onClick={lock}>
                        <Lock size={20} aria-hidden="true" />
                    </Button>
                ) : undefined
            }
        >
            {route === "today" && <TodayScreen onNavigate={navigate} />}
            {route === "history" && <HistoryScreen />}
            {route === "stats" && <StatsScreen />}
            {route === "breathe" && <BreatheScreen />}
            {route === "settings" && <SettingsScreen />}
        </AppShell>
    )
}
