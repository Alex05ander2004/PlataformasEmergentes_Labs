import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Pause, Play, Square } from "lucide-react"
import { Button } from "@/shared/ui/Button"
import { formatDuration } from "@/shared/logic/utils/date.utils"
import type { BreathingPhaseKind, BreathingTechnique } from "../breathing.catalog"
import { scaleAt, useBreathingSession } from "../use-breathing-session.hook"
import styles from "./BreathingPlayer.module.css"

const PHASE_COLORS: Record<BreathingPhaseKind, string> = {
    inhale: "var(--breath-inhale)",
    hold: "var(--breath-hold)",
    exhale: "var(--breath-exhale)",
}

/** Tamaño del círculo mientras el movimiento está reducido. */
const STATIC_SCALE = 0.8

interface BreathingPlayerProps {
    technique: BreathingTechnique
    totalSeconds: number
    onFinish: (elapsedSeconds: number) => void
    onCancel: (elapsedSeconds: number) => void
}

export function BreathingPlayer({ technique, totalSeconds, onFinish, onCancel }: BreathingPlayerProps) {
    const { state, pause, resume, stop, readElapsed } = useBreathingSession({
        technique,
        totalSeconds,
        onFinish,
    })

    const reducedMotion = usePrefersReducedMotion()
    const orbRef = useRef<HTMLDivElement>(null)
    const running = state.status === "running"

    /*
     * La escala del círculo se escribe directamente en el DOM a 60 fps.
     * Pasarla por el estado de React obligaría a re-renderizar el árbol en
     * cada fotograma; aquí solo cambia una propiedad de transformación, que
     * el compositor resuelve sin recalcular el diseño.
     */
    useEffect(() => {
        const orb = orbRef.current
        if (!orb) return

        if (reducedMotion) {
            orb.style.transform = `scale(${STATIC_SCALE})`
            return
        }

        if (!running) {
            // En pausa el círculo se queda donde estaba, sin seguir creciendo.
            orb.style.transform = `scale(${scaleAt(technique, readElapsed())})`
            return
        }

        let frame = 0
        const draw = () => {
            orb.style.transform = `scale(${scaleAt(technique, readElapsed())})`
            frame = requestAnimationFrame(draw)
        }
        frame = requestAnimationFrame(draw)

        return () => cancelAnimationFrame(frame)
    }, [running, reducedMotion, technique, readElapsed])

    const progress = totalSeconds === 0 ? 0 : Math.min(1, state.elapsed / totalSeconds)

    return (
        <div
            className={styles.player}
            style={{ "--phase-color": PHASE_COLORS[state.phase.kind] } as CSSProperties}
        >
            <div className={styles.stage}>
                <span className={styles.halo} aria-hidden="true" />
                <div ref={orbRef} className={styles.orb}>
                    {/* El texto de la fase se anuncia solo cuando cambia. */}
                    <p className={styles.orbText} aria-live="polite">
                        <span className={styles.phaseLabel}>{state.phase.label}</span>
                        <span className={styles.phaseCount}>{state.phaseRemaining}</span>
                    </p>
                </div>
            </div>

            <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${progress * 100}%` }} />
            </div>

            <div className={styles.meta}>
                <span>Ciclo {state.cycle + 1}</span>
                <span>Quedan {formatDuration(state.remaining)}</span>
            </div>

            <div className={styles.controls}>
                <Button variant="secondary" onClick={() => (running ? pause() : resume())}>
                    {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                    {running ? "Pausar" : "Continuar"}
                </Button>
                <Button variant="ghost" onClick={() => onCancel(stop())}>
                    <Square size={18} aria-hidden="true" />
                    Terminar
                </Button>
            </div>
        </div>
    )
}

function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = useState(
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    )

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)")
        const onChange = () => setReduced(media.matches)
        media.addEventListener("change", onChange)
        return () => media.removeEventListener("change", onChange)
    }, [])

    return reduced
}
