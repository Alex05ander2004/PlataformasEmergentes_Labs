import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react"
import { AlertCircle } from "lucide-react"
import styles from "./Form.module.css"

interface FieldShellProps {
    label: string
    hint?: string
    /** Contador u otro dato alineado a la derecha del texto de ayuda. */
    meta?: string
    error?: string
    children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode
}

/**
 * Envoltorio de campo: enlaza la etiqueta con el control mediante `htmlFor`
 * y publica ayuda y error con `aria-describedby`.
 */
function FieldShell({ label, hint, meta, error, children }: FieldShellProps) {
    const id = useId()
    const hintId = `${id}-hint`
    const errorId = `${id}-error`
    const describedBy = [hint || meta ? hintId : null, error ? errorId : null]
        .filter(Boolean)
        .join(" ")

    return (
        <div className={styles.field}>
            <label className={styles.label} htmlFor={id}>
                {label}
            </label>
            {children({ id, describedBy: describedBy || undefined, invalid: Boolean(error) })}
            {(hint || meta) && (
                <p className={styles.hint} id={hintId}>
                    {hint && <span>{hint}</span>}
                    {meta && <span>{meta}</span>}
                </p>
            )}
            {error && (
                <p className={styles.error} id={errorId} role="alert">
                    <AlertCircle size={16} aria-hidden="true" />
                    {error}
                </p>
            )}
        </div>
    )
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
    label: string
    hint?: string
    meta?: string
    error?: string
}

export function TextField({ label, hint, meta, error, className, ...rest }: TextFieldProps) {
    return (
        <FieldShell label={label} hint={hint} meta={meta} error={error}>
            {({ id, describedBy, invalid }) => (
                <input
                    {...rest}
                    id={id}
                    className={[styles.control, invalid && styles.invalid, className]
                        .filter(Boolean)
                        .join(" ")}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                />
            )}
        </FieldShell>
    )
}

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
    label: string
    hint?: string
    meta?: string
    error?: string
}

export function TextAreaField({ label, hint, meta, error, className, ...rest }: TextAreaFieldProps) {
    return (
        <FieldShell label={label} hint={hint} meta={meta} error={error}>
            {({ id, describedBy, invalid }) => (
                <textarea
                    {...rest}
                    id={id}
                    className={[styles.control, invalid && styles.invalid, className]
                        .filter(Boolean)
                        .join(" ")}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                />
            )}
        </FieldShell>
    )
}

interface SwitchProps {
    label: string
    description?: string
    checked: boolean
    disabled?: boolean
    onChange: (checked: boolean) => void
}

export function Switch({ label, description, checked, disabled, onChange }: SwitchProps) {
    const id = useId()

    return (
        <label className={styles.switchRow} htmlFor={id}>
            <span className={styles.switchText}>
                <span>{label}</span>
                {description && <span className={styles.switchDescription}>{description}</span>}
            </span>
            <span className={[styles.switchTrack, checked && styles.switchOn].filter(Boolean).join(" ")}>
                <input
                    id={id}
                    className={styles.switchInput}
                    type="checkbox"
                    role="switch"
                    checked={checked}
                    disabled={disabled}
                    onChange={event => onChange(event.target.checked)}
                />
                <span className={styles.switchThumb} />
            </span>
        </label>
    )
}
