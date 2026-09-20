import { useId, useState, type CSSProperties, type FormEvent } from "react"
import { Check } from "lucide-react"
import type { MoodLevel } from "@/entities/mood-entry.entity"
import { NOTE_MAX_LENGTH } from "@/entities/mood-entry.entity"
import { ACTIVITY_TAGS, MOOD_LEVELS } from "../mood.catalog"
import type { MoodDraft, MoodRecord } from "../mood.mapper"
import { MoodFace } from "./MoodFace"
import { Button } from "@/shared/ui/Button"
import { TextAreaField } from "@/shared/ui/Form"
import styles from "./MoodForm.module.css"

interface MoodFormProps {
    /** Registro a editar; si falta, el formulario crea uno nuevo (RF1). */
    record?: MoodRecord
    submitLabel?: string
    onSubmit: (draft: MoodDraft) => Promise<void>
    onCancel?: () => void
}

export function MoodForm({ record, submitLabel = "Guardar", onSubmit, onCancel }: MoodFormProps) {
    const groupName = useId()
    const [level, setLevel] = useState<MoodLevel | null>(record?.level ?? null)
    const [note, setNote] = useState(record?.note ?? "")
    const [tags, setTags] = useState<string[]>(record?.tags ?? [])
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const toggleTag = (tag: string) => {
        setTags(current =>
            current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag],
        )
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()

        // RF1: el nivel es obligatorio y se explica el motivo, no se falla en silencio.
        if (level === null) {
            setError("Elige cómo te sientes para poder guardar el registro.")
            return
        }

        setError(null)
        setSaving(true)
        try {
            await onSubmit({
                level,
                note: note.trim() || null,
                tags,
                recordedAt: record?.recordedAt ?? new Date(),
            })
        } finally {
            setSaving(false)
        }
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <fieldset className={styles.group}>
                <legend className={styles.legend}>¿Cómo te sientes?</legend>
                <div className={styles.scale}>
                    {MOOD_LEVELS.map(mood => {
                        const selected = mood.level === level
                        return (
                            <label
                                key={mood.level}
                                className={[styles.option, selected && styles.optionSelected]
                                    .filter(Boolean)
                                    .join(" ")}
                                style={
                                    {
                                        "--level-color": mood.color,
                                        "--level-ink": `var(--mood-${mood.level}-ink)`,
                                    } as CSSProperties
                                }
                            >
                                <input
                                    className={styles.optionInput}
                                    type="radio"
                                    name={groupName}
                                    value={mood.level}
                                    checked={selected}
                                    onChange={() => {
                                        setLevel(mood.level)
                                        setError(null)
                                    }}
                                />
                                <span className={styles.optionBody}>
                                    <MoodFace level={mood.level} size={34} />
                                    <span className={styles.optionLabel}>{mood.label}</span>
                                </span>
                                {selected && (
                                    <span className={styles.check} aria-hidden="true">
                                        <Check size={14} strokeWidth={3} />
                                    </span>
                                )}
                            </label>
                        )
                    })}
                </div>
                {error && (
                    <p role="alert" style={{ color: "var(--danger)", fontWeight: 600, marginTop: "var(--space-3)" }}>
                        {error}
                    </p>
                )}
            </fieldset>

            <fieldset className={styles.group}>
                <legend className={styles.legend}>¿Qué hiciste? (opcional)</legend>
                <div className={styles.tags}>
                    {ACTIVITY_TAGS.map(tag => {
                        const selected = tags.includes(tag)
                        return (
                            <label
                                key={tag}
                                className={[styles.tag, selected && styles.tagSelected]
                                    .filter(Boolean)
                                    .join(" ")}
                            >
                                <input
                                    className={styles.tagInput}
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleTag(tag)}
                                />
                                <span className={styles.tagText}>
                                    {selected && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                                    {tag}
                                </span>
                            </label>
                        )
                    })}
                </div>
            </fieldset>

            <TextAreaField
                label="Nota (opcional)"
                placeholder="Escribe lo que quieras recordar de este momento."
                value={note}
                maxLength={NOTE_MAX_LENGTH}
                meta={`${note.length} / ${NOTE_MAX_LENGTH}`}
                hint="Se guarda solo en este dispositivo."
                onChange={event => setNote(event.target.value)}
            />

            <div className={styles.actions}>
                {onCancel && (
                    <Button variant="secondary" onClick={onCancel} disabled={saving}>
                        Cancelar
                    </Button>
                )}
                <Button type="submit" loading={saving}>
                    {submitLabel}
                </Button>
            </div>
        </form>
    )
}
