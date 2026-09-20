import { useMemo, useState, type CSSProperties } from "react"
import { BarChart3 } from "lucide-react"
import { useMood } from "@/app/providers/mood.context"
import { Card } from "@/shared/ui/Card"
import { Banner, EmptyState, Segmented } from "@/shared/ui/Feedback"
import { MoodFace } from "@/features/mood/components/MoodFace"
import { moodOf, roundToLevel } from "@/features/mood/mood.catalog"
import {
    addDays,
    endOfDay,
    endOfMonth,
    formatMonth,
    startOfDay,
    startOfMonth,
} from "@/shared/logic/utils/date.utils"
import { MoodChart } from "./components/MoodChart"
import { dailyAverages, MIN_SAMPLES_FOR_SUMMARY, summarize } from "./stats.logic"
import styles from "./StatsScreen.module.css"

type Period = "week" | "month"

export function StatsScreen() {
    const { records } = useMood()
    const [period, setPeriod] = useState<Period>("week")

    const range = useMemo(() => {
        const now = new Date()
        if (period === "week") {
            return { from: startOfDay(addDays(now, -6)), to: endOfDay(now), label: "Últimos 7 días" }
        }
        // Mes en curso: se corta en el día de hoy, sin dibujar días futuros.
        return { from: startOfMonth(now), to: endOfDay(now > endOfMonth(now) ? endOfMonth(now) : now), label: formatMonth(now) }
    }, [period])

    const samples = useMemo(
        () =>
            records
                .filter(record => record.recordedAt >= range.from && record.recordedAt <= range.to)
                .map(record => ({ recordedAt: record.recordedAt, level: record.level, tags: record.tags })),
        [records, range],
    )

    const series = useMemo(() => dailyAverages(samples, range.from, range.to), [samples, range])
    const summary = useMemo(() => summarize(samples), [samples])

    if (records.length === 0) {
        return (
            <Card>
                <EmptyState
                    icon={<BarChart3 size={40} />}
                    title="Aún no hay datos que resumir"
                    description="Guarda algunos registros de ánimo y aquí verás tu evolución."
                />
            </Card>
        )
    }

    const averageLevel = summary.average === null ? null : roundToLevel(summary.average)

    return (
        <>
            <Segmented
                label="Período"
                value={period}
                onChange={setPeriod}
                options={[
                    { value: "week", label: "7 días" },
                    { value: "month", label: "Mes en curso" },
                ]}
            />

            <Card title="Evolución" subtitle={range.label}>
                <MoodChart data={series} caption={`Ánimo promedio diario. ${range.label}.`} />
            </Card>

            <Card title="Resumen" subtitle={`${summary.total} ${summary.total === 1 ? "registro" : "registros"} en el período`}>
                {summary.insufficientData ? (
                    <Banner tone="info" title="Datos insuficientes">
                        Con menos de {MIN_SAMPLES_FOR_SUMMARY} registros en el período no se muestran
                        conclusiones, porque unos pocos datos no describen bien una tendencia.
                    </Banner>
                ) : (
                    <div className={styles.metrics}>
                        {averageLevel && summary.average !== null && (
                            <div className={styles.metric}>
                                <span className={styles.metricLabel}>Ánimo promedio</span>
                                <span className={styles.metricValue}>
                                    <span
                                        className={styles.metricBadge}
                                        style={
                                            {
                                                "--level-color": moodOf(averageLevel).color,
                                                "--level-ink": `var(--mood-${averageLevel}-ink)`,
                                            } as CSSProperties
                                        }
                                    >
                                        <MoodFace level={averageLevel} size={26} />
                                    </span>
                                    {summary.average.toFixed(1)}
                                </span>
                                <span className={styles.metricNote}>{moodOf(averageLevel).label}</span>
                            </div>
                        )}

                        {summary.mostFrequent && (
                            <div className={styles.metric}>
                                <span className={styles.metricLabel}>Nivel más frecuente</span>
                                <span className={styles.metricValue}>
                                    <span
                                        className={styles.metricBadge}
                                        style={
                                            {
                                                "--level-color": moodOf(summary.mostFrequent).color,
                                                "--level-ink": `var(--mood-${summary.mostFrequent}-ink)`,
                                            } as CSSProperties
                                        }
                                    >
                                        <MoodFace level={summary.mostFrequent} size={26} />
                                    </span>
                                </span>
                                <span className={styles.metricNote}>{moodOf(summary.mostFrequent).label}</span>
                            </div>
                        )}
                    </div>
                )}
            </Card>

            {!summary.insufficientData && (
                <Card title="Actividades y días mejores">
                    {summary.betterDayTags.length === 0 ? (
                        <p className={styles.muted}>
                            Todavía no hay ninguna actividad que aparezca lo bastante seguido como para
                            compararla con el promedio.
                        </p>
                    ) : (
                        <>
                            <ul className={styles.tagList}>
                                {summary.betterDayTags.map(association => (
                                    <li key={association.tag} className={styles.tagRow}>
                                        <span className={styles.tagName}>{association.tag}</span>
                                        <span className={styles.tagDetail}>
                                            suele aparecer junto a días con mejor ánimo
                                        </span>
                                        <span className={styles.tagCount}>
                                            {association.count} {association.count === 1 ? "registro" : "registros"}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <p className={styles.disclaimer}>
                                Es una comparación descriptiva de tus propios datos. No indica que una
                                actividad cause un ánimo mejor.
                            </p>
                        </>
                    )}
                </Card>
            )}
        </>
    )
}
