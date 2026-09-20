import { useMemo, type CSSProperties } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/shared/ui/Button"
import { MoodFace } from "@/features/mood/components/MoodFace"
import { moodOf, MOOD_LEVELS, roundToLevel } from "@/features/mood/mood.catalog"
import type { MoodRecord } from "@/features/mood/mood.mapper"
import {
    dayKey,
    eachDay,
    endOfMonth,
    formatDayLong,
    formatMonth,
    isSameDay,
    startOfMonth,
    WEEKDAY_LABELS,
    weekdayIndex,
} from "@/shared/logic/utils/date.utils"
import { averagesByDay } from "../stats.logic"
import styles from "./MoodCalendar.module.css"

interface MoodCalendarProps {
    /** Mes visible; solo importan el año y el mes. */
    month: Date
    records: MoodRecord[]
    selected: Date | null
    onMonthChange: (month: Date) => void
    onSelectDay: (day: Date) => void
}

/**
 * RF5: vista mensual. Cada día pintado con el promedio de sus registros
 * redondeado al nivel más cercano; los días sin registro quedan vacíos.
 */
export function MoodCalendar({ month, records, selected, onMonthChange, onSelectDay }: MoodCalendarProps) {
    const first = startOfMonth(month)
    const last = endOfMonth(month)

    const byDay = useMemo(
        () => averagesByDay(records.map(record => ({ ...record, tags: record.tags }))),
        [records],
    )

    const days = useMemo(() => eachDay(first, last), [first, last])
    // Celdas en blanco hasta alinear el día 1 con su columna.
    const leadingBlanks = weekdayIndex(first)
    const today = new Date()

    const shiftMonth = (delta: number) => {
        onMonthChange(new Date(month.getFullYear(), month.getMonth() + delta, 1))
    }

    const isFutureMonth = first > today

    return (
        <div>
            <div className={styles.header}>
                <Button variant="ghost" iconOnly aria-label="Mes anterior" onClick={() => shiftMonth(-1)}>
                    <ChevronLeft size={20} aria-hidden="true" />
                </Button>
                <span className={styles.month} aria-live="polite">
                    {formatMonth(month)}
                </span>
                <Button
                    variant="ghost"
                    iconOnly
                    aria-label="Mes siguiente"
                    disabled={isFutureMonth}
                    onClick={() => shiftMonth(1)}
                >
                    <ChevronRight size={20} aria-hidden="true" />
                </Button>
            </div>

            <div className={styles.weekdays} aria-hidden="true">
                {WEEKDAY_LABELS.map((label, index) => (
                    <span key={index} className={styles.weekday}>
                        {label}
                    </span>
                ))}
            </div>

            <div className={styles.grid} role="grid" aria-label={`Calendario de ${formatMonth(month)}`}>
                {Array.from({ length: leadingBlanks }, (_, index) => (
                    <span key={`blank-${index}`} className={`${styles.cell} ${styles.padding}`} role="presentation" />
                ))}

                {days.map(day => {
                    const summary = byDay.get(dayKey(day))
                    const level = summary ? roundToLevel(summary.average) : null
                    const mood = level ? moodOf(level) : null

                    const label = mood
                        ? `${formatDayLong(day)}: ${mood.label}, ${summary!.count} ${summary!.count === 1 ? "registro" : "registros"}`
                        : `${formatDayLong(day)}: sin registros`

                    return (
                        <button
                            key={dayKey(day)}
                            type="button"
                            role="gridcell"
                            aria-label={label}
                            aria-selected={selected ? isSameDay(day, selected) : undefined}
                            className={[
                                styles.cell,
                                mood && styles.filled,
                                isSameDay(day, today) && styles.today,
                                selected && isSameDay(day, selected) && styles.selected,
                            ]
                                .filter(Boolean)
                                .join(" ")}
                            style={
                                mood
                                    ? ({
                                          "--level-color": mood.color,
                                          "--level-ink": `var(--mood-${level}-ink)`,
                                      } as CSSProperties)
                                    : undefined
                            }
                            onClick={() => onSelectDay(day)}
                        >
                            <span>{day.getDate()}</span>
                            {level && <MoodFace level={level} size={16} />}
                        </button>
                    )
                })}
            </div>

            <ul className={styles.legend}>
                {MOOD_LEVELS.map(mood => (
                    <li key={mood.level} className={styles.legendItem}>
                        <span
                            className={styles.legendSwatch}
                            style={
                                {
                                    "--level-color": mood.color,
                                    "--level-ink": `var(--mood-${mood.level}-ink)`,
                                } as CSSProperties
                            }
                        >
                            <MoodFace level={mood.level} size={14} />
                        </span>
                        {mood.label}
                    </li>
                ))}
            </ul>
        </div>
    )
}
