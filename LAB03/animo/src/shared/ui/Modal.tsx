import { useEffect, useRef, type ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "./Button"
import styles from "./Modal.module.css"

interface ModalProps {
    open: boolean
    title: string
    onClose: () => void
    /** Botones de acción fijos al pie. */
    footer?: ReactNode
    /** Oculta la cruz de cierre, para diálogos que exigen una decisión. */
    hideCloseButton?: boolean
    children: ReactNode
}

/**
 * Diálogo modal apoyado en el elemento nativo `<dialog>`.
 *
 * `showModal()` ya aporta la captura del foco, el cierre con Escape y el
 * bloqueo del fondo, así que no hace falta reimplementarlos.
 */
export function Modal({ open, title, onClose, footer, hideCloseButton, children }: ModalProps) {
    const ref = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const dialog = ref.current
        if (!dialog) return

        if (open && !dialog.open) {
            dialog.showModal()
        } else if (!open && dialog.open) {
            dialog.close()
        }
    }, [open])

    return (
        <dialog
            ref={ref}
            className={styles.dialog}
            aria-labelledby="modal-title"
            // Escape y el botón de retroceso disparan `cancel`.
            onCancel={event => {
                event.preventDefault()
                onClose()
            }}
            onClose={onClose}
        >
            <div className={styles.inner}>
                <header className={styles.header}>
                    <h2 id="modal-title">{title}</h2>
                    {!hideCloseButton && (
                        <Button variant="ghost" iconOnly aria-label="Cerrar" onClick={onClose}>
                            <X size={20} aria-hidden="true" />
                        </Button>
                    )}
                </header>
                <div className={styles.body}>{children}</div>
                {footer && <footer className={styles.footer}>{footer}</footer>}
            </div>
        </dialog>
    )
}

interface ConfirmDialogProps {
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    /** Usa el color de peligro cuando la acción es irreversible. */
    destructive?: boolean
    loading?: boolean
    onConfirm: () => void
    onCancel: () => void
}

export function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = "Confirmar",
    cancelLabel = "Cancelar",
    destructive = false,
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    return (
        <Modal
            open={open}
            title={title}
            onClose={onCancel}
            hideCloseButton
            footer={
                <>
                    <Button variant="secondary" onClick={onCancel} disabled={loading}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={destructive ? "danger" : "primary"}
                        onClick={onConfirm}
                        loading={loading}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <p className={styles.message}>{message}</p>
        </Modal>
    )
}
