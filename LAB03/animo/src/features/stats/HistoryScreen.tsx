import { useMemo, useState } from "react"
import { CalendarSearch } from "lucide-react"
import { useMood } from "@/app/providers/mood.context"
import { Card } from "@/shared/ui/Card"
import { EmptyState, Segmented, Skeleton } from "@/shared/ui/Feedback"
import { TextField } from "@/shared/ui/Form"
import { MoodList } from "@/features/mood/components/MoodList"
import { EntryEditor } from "@/features/mood/components/EntryEditor"
import type { MoodRecord } from "@/features/mood/mood.mapper"
import {
    addDays,
    dayKey,
    endOfDay,
    formatDayLong,
    startOfDay,
} from "@/shared/logic/utils/date.utils"
import { MoodCalendar } from "./components/MoodCalendar"

type RangePreset = "7" | "30" | "custom"

/** Convierte un valor de <input type="date"> en fecha local. */
function parseDateInput(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (!match) return null
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export function HistoryScreen() {
    const { status, records } = useMood()
    const [month, setMonth] = useState(() => new Date())
    const [selectedDay, setSelectedDay] = useState<Date | null>(null)
    const [preset, setPreset] = useState<RangePreset>("7")
    const [customFrom, setCustomFrom] = useState("")
    const [customTo, setCustomTo] = useState("")
    const [editing, setEditing] = useState<MoodRecord | null>(null)

    const dayRecords = useMemo(() => {
        if (!selectedDay) return []
        const key = dayKey(selectedDay)
        return records.filter(record => dayKey(record.recordedAt) === key)
    }, [records, selectedDay])

    /** RF6: filtro por rango de fechas sobre la lista cronológica. */
    const filtered = useMemo(() => {
        const now = new Date()

        if (preset === "custom") {
            const from = parseDateInput(customFrom)
            const to = parseDateInput(customTo)
            if (!from && !to) return records
            const start = from ? startOfDay(from) : new Date(0)
            const end = to ? endOfDay(to) : endOfDay(now)
            return records.filter(
                record => record.recordedAt >= start && record.recordedAt <= end,
            )
        }

        const days = Number(preset)
        const start = startOfDay(addDays(now, -(days - 1)))
        return records.filter(record => record.recordedAt >= start)
    }, [records, preset, customFrom, customTo])

    return (
        <>
            <Card>
                <MoodCalendar
                    month={month}
                    records={records}
                    selected={selectedDay}
                    onMonthChange={setMonth}
                    onSelectDay={day => setSelectedDay(current =>
                        current && dayKey(current) === dayKey(day) ? null : day,
                    )}
                />
            </Card>

            {selectedDay && (
                <Card
                    title={formatDayLong(selectedDay)}
                    subtitle={
                        dayRecords.length > 0
                            ? `${dayRecords.length} ${dayRecords.length === 1 ? "registro" : "registros"}`
                            : "Sin registros"
                    }
                    flush={dayRecords.length > 0}
                >
                    {dayRecords.length > 0 ? (
                        <MoodList records={dayRecords} onSelect={setEditing} />
                    ) : (
                        <p style={{ color: "var(--text-muted)" }}>
                            No hay registros guardados en esta fecha.
                        </p>
                    )}
                </Card>
            )}

            <Card title="Todos los registros">
                <div style={{ display: "grid", gap: "var(--space-4)" }}>
                    <Segmented
                        label="Rango de fechas"
                        value={preset}
                        onChange={setPreset}
                        options={[
                            { value: "7", label: "7 días" },
                            { value: "30", label: "30 días" },
                            { value: "custom", label: "Elegir" },
                        ]}
                    />

                    {preset === "custom" && (
                        <div style={{ display: "grid", gap: "var(--space-3)", gridTemplateColumns: "1fr 1fr" }}>
                            <TextField
                                label="Desde"
                                type="date"
                                value={customFrom}
                                max={customTo || undefined}
                                onChange={event => setCustomFrom(event.target.value)}
                            />
                            <TextField
                                label="Hasta"
                                type="date"
                                value={customTo}
                                min={customFrom || undefined}
                                onChange={event => setCustomTo(event.target.value)}
                            />
                        </div>
                    )}
                </div>

                <div style={{ marginTop: "var(--space-4)", marginInline: "calc(-1 * var(--space-5))" }}>
                    {status === "loading" && (
                        <div style={{ display: "grid", gap: "var(--space-3)", padding: "0 var(--space-5)" }}>
                            <Skeleton height="56px" radius="var(--radius)" />
                            <Skeleton height="56px" radius="var(--radius)" />
                            <Skeleton height="56px" radius="var(--radius)" />
                        </div>
                    )}

                    {status === "ready" && filtered.length === 0 && (
                        <EmptyState
                            icon={<CalendarSearch size={40} />}
                            title="Sin registros en este rango"
                            description="Prueba con otro rango de fechas."
                        />
                    )}

                    {status === "ready" && filtered.length > 0 && (
                        <MoodList records={filtered} showDate onSelect={setEditing} />
                    )}
                </div>
            </Card>

            <EntryEditor record={editing} onClose={() => setEditing(null)} />
        </>
    )
}
