import { useMemo, useState } from "react"
import { Button } from "@/shared/ui/Button"
import { moodOf, roundToLevel } from "@/features/mood/mood.catalog"
import { dayKey } from "@/shared/logic/utils/date.utils"
import type { DailyAverage } from "../stats.logic"
import styles from "./MoodChart.module.css"

const WIDTH = 320
const HEIGHT = 180
const PADDING = { top: 10, right: 8, bottom: 22, left: 26 }

const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom

interface MoodChartProps {
    data: DailyAverage[]
    /** Descripción del período, para el texto accesible. */
    caption: string
}

/**
 * RF7: gráfico de líneas del ánimo promedio diario.
 *
 * Se dibuja en SVG y no con una biblioteca de gráficos para no cargar una
 * dependencia pesada (RNF6). Los días sin registros se representan como
 * huecos, nunca como cero, porque un cero significaría un ánimo pésimo.
 */
export function MoodChart({ data, caption }: MoodChartProps) {
    const [showTable, setShowTable] = useState(false)

    const x = (index: number) =>
        PADDING.left + (data.length <= 1 ? PLOT_WIDTH / 2 : (index / (data.length - 1)) * PLOT_WIDTH)

    // El eje va de 1 a 5, con el 5 arriba.
    const y = (value: number) => PADDING.top + ((5 - value) / 4) * PLOT_HEIGHT

    /** Tramos continuos: cada hueco corta la línea en dos. */
    const segments = useMemo(() => {
        const result: { index: number; value: number }[][] = []
        let current: { index: number; value: number }[] = []

        data.forEach((point, index) => {
            if (point.value === null) {
                if (current.length > 0) result.push(current)
                current = []
            } else {
                current.push({ index, value: point.value })
            }
        })
        if (current.length > 0) result.push(current)
        return result
    }, [data])

    const filled = data.filter(point => point.value !== null).length

    const xLabelEvery = data.length > 10 ? Math.ceil(data.length / 6) : 1

    return (
        <div className={styles.wrapper}>
            <svg
                className={styles.chart}
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                role="img"
                aria-label={`Gráfico de ánimo promedio diario. ${caption}. ${filled} de ${data.length} días con registros.`}
            >
                {/* Rejilla y etiquetas del eje vertical */}
                {[1, 2, 3, 4, 5].map(level => (
                    <g key={level}>
                        <line
                            className={styles.gridLine}
                            x1={PADDING.left}
                            x2={WIDTH - PADDING.right}
                            y1={y(level)}
                            y2={y(level)}
                        />
                        <text className={styles.axisLabel} x={4} y={y(level) + 3}>
                            {level}
                        </text>
                    </g>
                ))}

                {segments.map((segment, segmentIndex) => {
                    const path = segment
                        .map((point, index) => `${index === 0 ? "M" : "L"} ${x(point.index)} ${y(point.value)}`)
                        .join(" ")

                    if (segment.length === 1) return null

                    const areaPath = `${path} L ${x(segment[segment.length - 1].index)} ${y(1)} L ${x(segment[0].index)} ${y(1)} Z`

                    return (
                        <g key={segmentIndex}>
                            <path className={styles.area} d={areaPath} />
                            <path className={styles.line} d={path} />
                        </g>
                    )
                })}

                {/* Puntos coloreados con el nivel redondeado de cada día */}
                {data.map((point, index) =>
                    point.value === null ? null : (
                        <circle
                            key={dayKey(point.date)}
                            className={styles.point}
                            cx={x(index)}
                            cy={y(point.value)}
                            r={data.length > 14 ? 2.6 : 3.6}
                            fill={moodOf(roundToLevel(point.value)).color}
                        />
                    ),
                )}

                {/* Etiquetas del eje horizontal */}
                {data.map((point, index) =>
                    index % xLabelEvery === 0 ? (
                        <text
                            key={`label-${dayKey(point.date)}`}
                            className={styles.axisLabel}
                            x={x(index)}
                            y={HEIGHT - 6}
                            textAnchor="middle"
                        >
                            {point.date.getDate()}
                        </text>
                    ) : null,
                )}
            </svg>

            {/* Alternativa en tabla, para leer los datos sin interpretar el dibujo. */}
            <Button
                className={styles.toggle}
                variant="ghost"
                size="sm"
                aria-expanded={showTable}
                onClick={() => setShowTable(value => !value)}
            >
                {showTable ? "Ocultar tabla de datos" : "Ver tabla de datos"}
            </Button>

            {showTable && (
                <table className={styles.table}>
                    <caption>{caption}</caption>
                    <thead>
                        <tr>
                            <th scope="col">Día</th>
                            <th scope="col">Promedio</th>
                            <th scope="col">Registros</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(point => (
                            <tr key={`row-${dayKey(point.date)}`}>
                                <th scope="row">{dayKey(point.date)}</th>
                                <td>
                                    {point.value === null
                                        ? "Sin datos"
                                        : `${point.value.toFixed(1)} · ${moodOf(roundToLevel(point.value)).label}`}
                                </td>
                                <td>{point.count}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    )
}
