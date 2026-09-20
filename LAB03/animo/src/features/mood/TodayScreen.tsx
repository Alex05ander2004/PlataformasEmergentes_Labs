import { useMemo, useState } from "react"
import { Bell, NotebookPen, Wind } from "lucide-react"
import { useMood } from "@/app/providers/mood.context"
import { useSettings } from "@/app/providers/settings.context"
import { useReminder } from "@/features/reminder/use-reminder.hook"
import { Button } from "@/shared/ui/Button"
import { Card } from "@/shared/ui/Card"
import { Banner, EmptyState, Skeleton } from "@/shared/ui/Feedback"
import { useToast } from "@/shared/ui/toast.context"
import { isSameDay } from "@/shared/logic/utils/date.utils"
import type { RouteId } from "@/app/routing/router"
import { MoodForm } from "./components/MoodForm"
import { MoodList } from "./components/MoodList"
import { EntryEditor } from "./components/EntryEditor"
import type { MoodRecord } from "./mood.mapper"

interface TodayScreenProps {
    onNavigate: (route: RouteId) => void
}

export function TodayScreen({ onNavigate }: TodayScreenProps) {
    const { status, records, create } = useMood()
    const { reminder } = useSettings()
    const { notify, notifyError } = useToast()
    const [editing, setEditing] = useState<MoodRecord | null>(null)

    const todayRecords = useMemo(() => {
        const now = new Date()
        return records.filter(record => isSameDay(record.recordedAt, now))
    }, [records])

    const { showNotice, dismissNotice } = useReminder(reminder, todayRecords.length > 0)

    return (
        <>
            {showNotice && (
                <Banner tone="warning" title="Recordatorio de hoy">
                    <span>Aún no has registrado cómo te sientes hoy.</span>
                    <Button size="sm" variant="secondary" onClick={dismissNotice}>
                        <Bell size={16} aria-hidden="true" />
                        Entendido
                    </Button>
                </Banner>
            )}

            <Card title="Nuevo registro" subtitle="Puedes registrar tu ánimo las veces que quieras al día.">
                <MoodForm
                    onSubmit={async draft => {
                        try {
                            await create(draft)
                            notify("Registro guardado")
                        } catch (error) {
                            notifyError(error instanceof Error ? error.message : "No se pudo guardar")
                        }
                    }}
                />
            </Card>

            <Card
                title="Hoy"
                subtitle={
                    todayRecords.length > 0
                        ? `${todayRecords.length} ${todayRecords.length === 1 ? "registro" : "registros"}`
                        : undefined
                }
                flush={todayRecords.length > 0}
            >
                {status === "loading" && (
                    <div style={{ display: "grid", gap: "var(--space-3)", padding: "var(--space-5)" }}>
                        <Skeleton height="56px" radius="var(--radius)" />
                        <Skeleton height="56px" radius="var(--radius)" />
                    </div>
                )}

                {status === "ready" && todayRecords.length === 0 && (
                    <EmptyState
                        icon={<NotebookPen size={40} />}
                        title="Todavía no hay registros de hoy"
                        description="Cuando guardes uno aparecerá aquí."
                    />
                )}

                {status === "ready" && todayRecords.length > 0 && (
                    <MoodList records={todayRecords} onSelect={setEditing} />
                )}
            </Card>

            <Card
                title="¿Necesitas una pausa?"
                subtitle="Ejercicios de respiración guiada de 1, 3 o 5 minutos."
            >
                <Button variant="secondary" block onClick={() => onNavigate("breathe")}>
                    <Wind size={18} aria-hidden="true" />
                    Ir a respiración guiada
                </Button>
            </Card>

            <EntryEditor record={editing} onClose={() => setEditing(null)} />
        </>
    )
}
