import { useEffect, useState } from "react"
import { Database, Trash2 } from "lucide-react"
import { useMood } from "@/app/providers/mood.context"
import { useSettings } from "@/app/providers/settings.context"
import type { ThemePreference } from "@/app/providers/settings.types"
import { MOOD_REPO } from "@/repositories/mood.repo.service"
import { BREATHING_REPO } from "@/repositories/breathing.repo.service"
import { SETTINGS_REPO } from "@/repositories/settings.repo.service"
import { requestNotificationPermission } from "@/features/reminder/use-reminder.hook"
import { PinSetupDialog } from "@/features/security/PinSetupDialog"
import { Button } from "@/shared/ui/Button"
import { Card } from "@/shared/ui/Card"
import { Banner, Segmented } from "@/shared/ui/Feedback"
import { Switch, TextField } from "@/shared/ui/Form"
import { ConfirmDialog } from "@/shared/ui/Modal"
import { useToast } from "@/shared/ui/toast.context"
import {
    clearBrowserStorage,
    estimateStorage,
    formatBytes,
    isStoragePersisted,
    type StorageUsage,
} from "@/shared/logic/utils/storage.utils"
import styles from "./SettingsScreen.module.css"

export function SettingsScreen() {
    const { reminder, setReminder, pin, setPin, theme, setTheme } = useSettings()
    const { records, reload } = useMood()
    const { notify, notifyError } = useToast()

    const [pinDialogOpen, setPinDialogOpen] = useState(false)
    const [confirmWipe, setConfirmWipe] = useState(false)
    const [wiping, setWiping] = useState(false)
    const [persisted, setPersisted] = useState<boolean | null>(null)
    const [usage, setUsage] = useState<StorageUsage | null>(null)

    useEffect(() => {
        void isStoragePersisted().then(setPersisted)
        void estimateStorage().then(setUsage)
    }, [records.length])

    const toggleReminder = async (enabled: boolean) => {
        if (enabled) {
            const granted = await requestNotificationPermission()
            if (!granted) {
                notify("Sin permiso de notificaciones verás el aviso dentro de la aplicación.")
            }
        }
        await setReminder({ ...reminder, enabled })
    }

    /** RF14: borrado total e irreversible. */
    const wipe = async () => {
        setWiping(true)
        try {
            await MOOD_REPO.clear()
            await BREATHING_REPO.clear()
            await SETTINGS_REPO.clear()
            await clearBrowserStorage()
            await reload()
            notify("Se han borrado todos los datos")
            // El aviso inicial y los ajustes vuelven a su estado de origen.
            window.location.reload()
        } catch (error) {
            notifyError(error instanceof Error ? error.message : "No se pudo completar el borrado")
            setWiping(false)
            setConfirmWipe(false)
        }
    }

    return (
        <>
            <Card title="Recordatorio diario">
                <div className={styles.stack}>
                    <Switch
                        label="Activar recordatorio"
                        description="Un solo aviso al día, a la hora que elijas."
                        checked={reminder.enabled}
                        onChange={checked => void toggleReminder(checked)}
                    />

                    {reminder.enabled && (
                        <TextField
                            label="Hora"
                            type="time"
                            value={reminder.time}
                            onChange={event => void setReminder({ ...reminder, time: event.target.value })}
                        />
                    )}

                    <Banner tone="info" title="Cómo funciona">
                        El aviso aparece mientras la aplicación está abierta o al volver a abrirla. Una
                        aplicación web no puede programar notificaciones con la aplicación cerrada sin
                        un servidor de envío, y este proyecto no usa ninguno.
                    </Banner>
                </div>
            </Card>

            <Card title="Bloqueo con PIN">
                <div className={styles.stack}>
                    <p className={styles.muted}>
                        {pin
                            ? "La aplicación pide el PIN al abrirse y al volver tras un rato en segundo plano."
                            : "Sin PIN, cualquiera que abra la aplicación puede ver tus registros."}
                    </p>

                    {pin ? (
                        <div className={styles.row}>
                            <Button variant="secondary" onClick={() => setPinDialogOpen(true)}>
                                Cambiar PIN
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={async () => {
                                    await setPin(null)
                                    notify("Bloqueo desactivado")
                                }}
                            >
                                Quitar PIN
                            </Button>
                        </div>
                    ) : (
                        <Button variant="secondary" onClick={() => setPinDialogOpen(true)}>
                            Configurar PIN
                        </Button>
                    )}
                </div>
            </Card>

            <Card title="Apariencia">
                <Segmented
                    label="Tema"
                    value={theme}
                    onChange={value => void setTheme(value as ThemePreference)}
                    options={[
                        { value: "system", label: "Sistema" },
                        { value: "light", label: "Claro" },
                        { value: "dark", label: "Oscuro" },
                    ]}
                />
            </Card>

            <Card title="Tus datos">
                <div className={styles.stack}>
                    <ul className={styles.facts}>
                        <li className={styles.fact}>
                            <Database size={18} aria-hidden="true" />
                            <span>
                                {records.length} {records.length === 1 ? "registro" : "registros"} de ánimo
                                {usage && ` · ${formatBytes(usage.usageBytes)} ocupados`}
                            </span>
                        </li>
                    </ul>

                    {persisted === false && (
                        <Banner tone="warning" title="Almacenamiento no persistente">
                            El navegador puede borrar los datos si necesita espacio. Instalar la
                            aplicación en la pantalla de inicio suele bastar para que conceda el modo
                            persistente.
                        </Banner>
                    )}

                    <Button variant="danger" onClick={() => setConfirmWipe(true)}>
                        <Trash2 size={18} aria-hidden="true" />
                        Borrar todos los datos
                    </Button>
                </div>
            </Card>

            <Card title="Acerca de Ánimo">
                <div className={styles.stack}>
                    <p className={styles.muted}>
                        Ánimo es una herramienta de autoseguimiento. No emite diagnósticos, no ofrece
                        orientación psicológica, no sustituye la atención de un profesional y no es un
                        servicio de emergencia.
                    </p>
                    <p className={styles.muted}>
                        Todo el procesamiento ocurre en este dispositivo: no hay cuentas, ni servidor
                        propio, ni servicios de analítica de terceros.
                    </p>
                </div>
            </Card>

            <PinSetupDialog
                open={pinDialogOpen}
                onClose={() => setPinDialogOpen(false)}
                onCreated={async credential => {
                    await setPin(credential)
                    notify("PIN guardado")
                }}
            />

            <ConfirmDialog
                open={confirmWipe}
                title="¿Borrar todos los datos?"
                message="Se eliminarán los registros de ánimo, las sesiones de respiración, los ajustes y el PIN. La acción no se puede deshacer."
                confirmLabel="Borrar todo"
                destructive
                loading={wiping}
                onConfirm={wipe}
                onCancel={() => setConfirmWipe(false)}
            />
        </>
    )
}
