import { useCallback, useEffect, useRef, useState } from "react"
import type { MoodPhase, BreathingTechnique } from "./breathing.catalog"
import { cycleSeconds } from "./breathing.catalog"
 
export type SessionStatus = "running" | "paused" | "finished"
 
export interface SessionState {
    status: SessionStatus
    elapsed: number
    remaining: number
    phase: BreathingPhase
    phaseRemaining: number
    cycle: number
}
 
const UI_REFRESH_MS = 250
 
interface Options {
    technique: BreathingTechnique
    totalSeconds: number
    onFinish: (elapsedSeconds: number) => void
}
 
export function useBreathingSession({ technique, totalSeconds, onFinish }: Options) {
    const [status, setStatus] = useState<SessionStatus>("running")
    const [elapsed, setElapsed] = useState(0)
 
    const accumulatedRef = useRef(0)
    const resumedAtRef = useRef<number | null>(null)
 
    const readElapsed = useCallback(() => {
        const running = resumedAtRef.current === null ? 0 : performance.now() - resumedAtRef.current
        return Math.min((accumulatedRef.current + running) / 1000, totalSeconds)
    }, [totalSeconds])
 
    useEffect(() => {
        if (status !== "running") return
 
        if (resumedAtRef.current === null) {
            resumedAtRef.current = performance.now()
        }
 
        const timer = window.setInterval(() => {
            const value = readElapsed()
            setElapsed(value)
 
            if (value >= totalSeconds) {
                accumulatedRef.current = totalSeconds * 1000
                resumedAtRef.current = null
                setStatus("finished")
            }
        }, UI_REFRESH_MS)
 
        return () => window.clearInterval(timer)
    }, [status, totalSeconds, readElapsed])
 
    const onFinishRef = useRef(onFinish)
    useEffect(() => {
        onFinishRef.current = onFinish
    })
 
    useEffect(() => {
        if (status !== "finished") return
        onFinishRef.current(Math.round(totalSeconds))
    }, [status, totalSeconds])
 
    const pause = useCallback(() => {
        if (resumedAtRef.current !== null) {
            accumulatedRef.current += performance.now() - resumedAtRef.current
            resumedAtRef.current = null
        }
        setStatus(current => (current === "running" ? "paused" : current))
    }, [])
 
    const resume = useCallback(() => {
        setStatus(current => (current === "paused" ? "running" : current))
    }, [])
 
    const stop = useCallback(() => {
        const value = Math.round(readElapsed())
        accumulatedRef.current = 0
        resumedAtRef.current = null
        return value
    }, [readElapsed])
 
    useEffect(() => {
        const onVisibility = () => {
            if (document.visibilityState === "hidden") pause()
        }
        document.addEventListener("visibilitychange", onVisibility)
        return () => document.removeEventListener("visibilitychange", onVisibility)
    }, [pause])
 
    const { phase, phaseRemaining, cycle } = phaseAt(technique, elapsed)
 
    const state: SessionState = {
        status,
        elapsed,
        remaining: Math.max(0, totalSeconds - elapsed),
        phase,
        phaseRemaining,
        cycle,
    }
 
    return { state, pause, resume, stop, readElapsed }
}
 
export function scaleAt(technique: BreathingTechnique, elapsed: number): number {
    return phaseAt(technique, elapsed).scale
}
 
function phaseAt(technique: BreathingTechnique, elapsed: number) {
    const total = cycleSeconds(technique)
    const cycle = Math.floor(elapsed / total)
    let offset = elapsed % total
 
    for (let index = 0; index < technique.phases.length; index++) {
        const phase = technique.phases[index]
        if (offset < phase.seconds) {
            const previous =
                index === 0 ? technique.phases[technique.phases.length - 1] : technique.phases[index - 1]
            const progress = offset / phase.seconds
            return {
                phase,
                phaseRemaining: Math.max(1, Math.ceil(phase.seconds - offset)),
                scale: previous.scale + (phase.scale - previous.scale) * progress,
                cycle,
            }
        }
        offset -= phase.seconds
    }
 
    const last = technique.phases[technique.phases.length - 1]
    return { phase: last, phaseRemaining: 0, scale: last.scale, cycle }
}