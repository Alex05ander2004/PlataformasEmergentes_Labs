import { useState } from "react"
import { Button } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"
import { TextField } from "@/shared/ui/Form"
import { Banner } from "@/shared/ui/Feedback"
import {
    createPinCredential,
    isValidPinFormat,
    PIN_MAX_LENGTH,
    PIN_MIN_LENGTH,
    type PinCredential,
} from "./pin.crypto"

interface PinSetupDialogProps {
    open: boolean
    onClose: () => void
    onCreated: (credential: PinCredential) => Promise<void>
}

/** RF13: creación del PIN, con confirmación. */
export function PinSetupDialog({ open, onClose, onCreated }: PinSetupDialogProps) {
    const [pin, setPin] = useState("")
    const [confirmation, setConfirmation] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const close = () => {
        setPin("")
        setConfirmation("")
        setError(null)
        onClose()
    }

    const submit = async () => {
        if (!isValidPinFormat(pin)) {
            setError(`El PIN debe tener entre ${PIN_MIN_LENGTH} y ${PIN_MAX_LENGTH} dígitos.`)
            return
        }
        if (pin !== confirmation) {
            setError("Los dos PIN no coinciden.")
            return
        }

        setSaving(true)
        try {
            await onCreated(await createPinCredential(pin))
            close()
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "No se pudo guardar el PIN")
        } finally {
            setSaving(false)
        }
    }

    return (
        <Modal
            open={open}
            title="Crear PIN"
            onClose={close}
            footer={
                <>
                    <Button variant="secondary" onClick={close} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button onClick={submit} loading={saving}>
                        Guardar PIN
                    </Button>
                </>
            }
        >
            <div style={{ display: "grid", gap: "var(--space-4)" }}>
                <TextField
                    label="PIN"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={PIN_MAX_LENGTH}
                    value={pin}
                    error={error ?? undefined}
                    hint={`Entre ${PIN_MIN_LENGTH} y ${PIN_MAX_LENGTH} dígitos.`}
                    onChange={event => {
                        setPin(event.target.value.replace(/\D/g, ""))
                        setError(null)
                    }}
                />

                <TextField
                    label="Repite el PIN"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={PIN_MAX_LENGTH}
                    value={confirmation}
                    onChange={event => {
                        setConfirmation(event.target.value.replace(/\D/g, ""))
                        setError(null)
                    }}
                />

                <Banner tone="warning" title="Qué protege el PIN">
                    El PIN evita que alguien abra la aplicación sin permiso, pero no cifra los
                    registros guardados en el dispositivo: quien tenga acceso técnico al navegador
                    podría leerlos con herramientas de desarrollo. Si olvidas el PIN, la única salida
                    es borrar todos los datos.
                </Banner>
            </div>
        </Modal>
    )
}
