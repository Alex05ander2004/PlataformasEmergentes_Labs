import { useCallback, useEffect, useMemo, useState } from "react"
import { Check, Wind } from "lucide-react"
import { BreathingSession, type BreathingTechniqueId } from "@/entities/breathing-session.entity"
import { BREATHING_REPO } from "@/repositories/breathing.repo.service"
import { useOnStart } from "@/shared/logic/events/use-on-start.hook"
import { Button } from "@/shared/ui/Button"
import { Card } from "@/shared/ui/Card"
import { Banner, EmptyState, Segmented } from "@/shared/ui/Feedback"
import { Modal } from "@/shared/ui/Modal"
import { useToast } from "@/shared/ui/toast.context"
import { formatDayLong, formatDuration, formatTime } from "@/shared/logic/utils/date.utils"
import {
    BOX_SECONDS_DEFAULT,
    BOX_SECONDS_MAX,
    BOX_SECONDS_MIN,
    boxBreathing,
    cycleCount,
    cyclicSighing,
    SESSION_DURATIONS,
    techniqueName,
    type SessionDuration,
} from "./breathing.catalog"
import { BreathingPlayer } from "./components/BreathingPlayer"
import styles from "./BreatheScreen.module.css"

export function BreatheScreen() {
    const { notify, notifyError } = useToast()
    const [techniqueId, setTechniqueId] = useState<BreathingTechniqueId>("box")
    const [boxSeconds, setBoxSeconds] = useState(BOX_SECONDS_DEFAULT)
    const [duration, setDuration] = useState<SessionDuration>(180)
    const [playing, setPlaying] = useState(false)
    const [history, setHistory] = useState<BreathingSession[]>([])

    const technique = useMemo(
        () => (techniqueId === "box" ? boxBreathing(boxSeconds) : cyclicSighing()),
        [techniqueId, boxSeconds],
    )

    const loadHistory = useCallback(async () => {
        try {
            setHistory(await BREATHING_REPO.findCompleted())
        } catch (error) {
            notifyError(error instanceof Error ? error.message : "No se pudo leer el historial")
        }
    }, [notifyError])

    useOnStart(BREATHING_REPO, () => {
        void loadHistory()
    })

    /** RF11: se guarda la sesión, pero solo las completadas van al historial. */
    const save = useCallback(
        async (elapsedSeconds: number, completed: boolean) => {
            const session = new BreathingSession()
            session.startedAt = new Date(Date.now() - elapsedSeconds * 1000)
            session.technique = techniqueId
            session.plannedSeconds = duration
            session.elapsedSeconds = elapsedSeconds
            session.completed = completed

            try {
                await BREATHING_REPO.persist(session)
                if (completed) await loadHistory()
            } catch (error) {
                notifyError(error instanceof Error ? error.message : "No se pudo guardar la sesión")
            }
        },
        [techniqueId, duration, loadHistory, notifyError],
    )

    return (
        <>
            <Banner tone="warning" title="Antes de empezar">
                Puedes detener el ejercicio en cualquier momento y volver a respirar con normalidad si
                sientes molestias. Si tienes alguna afección médica, consúltalo antes con un
                profesional de la salud.
            </Banner>

            <Card title="Técnica">
                <div className={styles.techniques}>
                    {(["box", "cyclic-sigh"] as const).map(id => {
                        const option = id === "box" ? boxBreathing(boxSeconds) : cyclicSighing()
                        const selected = id === techniqueId
                        return (
                            <button
                                key={id}
                                type="button"
                                className={[styles.technique, selected && styles.techniqueSelected]
                                    .filter(Boolean)
                                    .join(" ")}
                                aria-pressed={selected}
                                onClick={() => setTechniqueId(id)}
                            >
                                <span className={styles.techniqueHead}>
                                    <span className={styles.techniqueName}>{option.name}</span>
                                    {selected && <Check size={18} aria-hidden="true" />}
                                </span>
                                <span className={styles.techniqueSummary}>{option.summary}</span>
                            </button>
                        )
                    })}
                </div>

                {techniqueId === "box" && (
                    <div className={styles.sliderRow}>
                        <label className={styles.sliderLabel} htmlFor="box-seconds">
                            Segundos por fase: <strong>{boxSeconds} s</strong>
                        </label>
                        <input
                            id="box-seconds"
                            className={styles.slider}
                            type="range"
                            min={BOX_SECONDS_MIN}
                            max={BOX_SECONDS_MAX}
                            step={1}
                            value={boxSeconds}
                            onChange={event => setBoxSeconds(Number(event.target.value))}
                        />
                        <p className={styles.hint}>
                            El estudio de referencia ajustaba la duración con una prueba de tolerancia
                            al CO₂ que esta aplicación no incluye, así que el rango es conservador.
                        </p>
                    </div>
                )}
            </Card>

            <Card title="Duración" subtitle={`${cycleCount(technique, duration)} ciclos completos`}>
                <Segmented
                    label="Duración de la sesión"
                    value={String(duration)}
                    onChange={value => setDuration(Number(value) as SessionDuration)}
                    options={SESSION_DURATIONS.map(seconds => ({
                        value: String(seconds),
                        label: `${seconds / 60} min`,
                    }))}
                />

                <Button block style={{ marginTop: "var(--space-5)" }} onClick={() => setPlaying(true)}>
                    <Wind size={18} aria-hidden="true" />
                    Comenzar sesión
                </Button>
            </Card>

            <Card title="Sesiones completadas" flush={history.length > 0}>
                {history.length === 0 ? (
                    <EmptyState
                        icon={<Wind size={40} />}
                        title="Todavía no hay sesiones"
                        description="Las sesiones que termines aparecerán aquí."
                    />
                ) : (
                    <ul className={styles.history}>
                        {history.map(session => {
                            const startedAt = new Date(session.startedAt)
                            return (
                                <li key={session.id} className={styles.historyRow}>
                                    <span className={styles.historyName}>
                                        {techniqueName(session.technique)}
                                    </span>
                                    <span className={styles.historyMeta}>
                                        {formatDayLong(startedAt)} · {formatTime(startedAt)}
                                    </span>
                                    <span className={styles.historyDuration}>
                                        {formatDuration(session.plannedSeconds)}
                                    </span>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </Card>

            <SessionModal
                open={playing}
                technique={technique.name}
                onRequestClose={() => setPlaying(false)}
            >
                <BreathingPlayer
                    technique={technique}
                    totalSeconds={duration}
                    onFinish={async elapsed => {
                        await save(elapsed, true)
                        setPlaying(false)
                        notify("Sesión completada")
                    }}
                    onCancel={async elapsed => {
                        setPlaying(false)
                        if (elapsed > 0) await save(elapsed, false)
                    }}
                />
            </SessionModal>
        </>
    )
}

/** Mantiene la pantalla encendida mientras dura la sesión, si se puede. */
function SessionModal({
    open,
    technique,
    onRequestClose,
    children,
}: {
    open: boolean
    technique: string
    onRequestClose: () => void
    children: React.ReactNode
}) {
    useEffect(() => {
        if (!open || !("wakeLock" in navigator)) return

        let sentinel: WakeLockSentinel | null = null
        let cancelled = false

        navigator.wakeLock
            .request("screen")
            .then(lock => {
                if (cancelled) {
                    void lock.release()
                    return
                }
                sentinel = lock
            })
            // El bloqueo de pantalla es opcional: si el navegador lo niega,
            // la sesión sigue funcionando igual.
            .catch(() => undefined)

        return () => {
            cancelled = true
            void sentinel?.release()
        }
    }, [open])

    return (
        <Modal open={open} title={technique} onClose={onRequestClose}>
            {open && children}
        </Modal>
    )
}
