import type { CSSProperties } from "react"
import { ChevronRight } from "lucide-react"
import { formatDayLong, formatTime, isSameDay } from "@/shared/logic/utils/date.utils"
import { moodOf } from "../mood.catalog"
import type { MoodRecord } from "../mood.mapper"
import { MoodFace } from "./MoodFace"
import styles from "./MoodList.module.css"

interface MoodListProps {
    records: MoodRecord[]
    /** Muestra la fecha completa en vez de solo la hora. */
    showDate?: boolean
    onSelect: (record: MoodRecord) => void
}

/** RF6: lista de registros, del más reciente al más antiguo. */
export function MoodList({ records, showDate = false, onSelect }: MoodListProps) {
    const today = new Date()

    return (
        <ul className={styles.list}>
            {records.map(record => {
                const mood = moodOf(record.level)
                const when =
                    showDate && !isSameDay(record.recordedAt, today)
                        ? `${formatDayLong(record.recordedAt)}, ${formatTime(record.recordedAt)}`
                        : formatTime(record.recordedAt)

                return (
                    <li key={record.id}>
                        <button
                            type="button"
                            className={styles.item}
                            onClick={() => onSelect(record)}
                            aria-label={`${mood.label}, ${when}. Abrir para editar.`}
                        >
                            <span
                                className={styles.badge}
                                style={
                                    {
                                        "--level-color": mood.color,
                                        "--level-ink": `var(--mood-${record.level}-ink)`,
                                    } as CSSProperties
                                }
                            >
                                <MoodFace level={record.level} size={26} />
                            </span>

                            <span className={styles.body}>
                                <span className={styles.topLine}>
                                    <span className={styles.level}>{mood.label}</span>
                                    <span className={styles.time}>{when}</span>
                                </span>

                                {record.note && <span className={styles.note}>{record.note}</span>}

                                {record.tags.length > 0 && (
                                    <span className={styles.tags}>
                                        {record.tags.map(tag => (
                                            <span key={tag} className={styles.tagChip}>
                                                {tag}
                                            </span>
                                        ))}
                                    </span>
                                )}
                            </span>

                            <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
                        </button>
                    </li>
                )
            })}
        </ul>
    )
}
