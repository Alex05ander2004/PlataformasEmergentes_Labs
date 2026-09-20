import { useState } from "react"
import { Trash2 } from "lucide-react"
import { useMood } from "@/app/providers/mood.context"
import { useToast } from "@/shared/ui/toast.context"
import { Button } from "@/shared/ui/Button"
import { ConfirmDialog, Modal } from "@/shared/ui/Modal"
import { formatDayLong, formatTime } from "@/shared/logic/utils/date.utils"
import type { MoodRecord } from "../mood.mapper"
import { MoodForm } from "./MoodForm"

interface EntryEditorProps {
    record: MoodRecord | null
    onClose: () => void
}

/** RF4: edición y borrado de un registro anterior. */
export function EntryEditor({ record, onClose }: EntryEditorProps) {
    const { update, remove } = useMood()
    const { notify, notifyError } = useToast()
    const [confirmingDelete, setConfirmingDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)

    if (!record) return null

    const handleDelete = async () => {
        setDeleting(true)
        try {
            await remove(record.id)
            notify("Registro eliminado")
            setConfirmingDelete(false)
            onClose()
        } catch (error) {
            notifyError(error instanceof Error ? error.message : "No se pudo eliminar")
        } finally {
            setDeleting(false)
        }
    }

    return (
        <>
            <Modal
                open={!confirmingDelete}
                title="Editar registro"
                onClose={onClose}
                footer={
                    <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
                        <Trash2 size={18} aria-hidden="true" />
                        Eliminar registro
                    </Button>
                }
            >
                <p style={{ color: "var(--text-muted)", marginBottom: "var(--space-4)" }}>
                    {formatDayLong(record.recordedAt)} a las {formatTime(record.recordedAt)}
                </p>

                <MoodForm
                    record={record}
                    submitLabel="Guardar cambios"
                    onCancel={onClose}
                    onSubmit={async draft => {
                        try {
                            await update(record.id, draft)
                            notify("Registro actualizado")
                            onClose()
                        } catch (error) {
                            notifyError(error instanceof Error ? error.message : "No se pudo guardar")
                        }
                    }}
                />
            </Modal>

            <ConfirmDialog
                open={confirmingDelete}
                title="¿Eliminar este registro?"
                message="La acción no se puede deshacer. El calendario y el resumen se recalcularán."
                confirmLabel="Eliminar"
                destructive
                loading={deleting}
                onConfirm={handleDelete}
                onCancel={() => setConfirmingDelete(false)}
            />
        </>
    )
}
