// ─────────────────────────────────────────────────────────────────────────────
// logger.ts  v3 — con parent reference + op.end() flush
// ─────────────────────────────────────────────────────────────────────────────
 
import { TRACE_REGISTRY } from "./registry"
 
export type LogLevel = 'debug' | 'info' | 'success' | 'warn' | 'error' | 'silent'
 
const LEVELS: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    success: 2,
    warn: 3,
    error: 4,
    silent: 99,
}
 
const STYLES: Record<string, string> = {
    debug: 'color:#94a3b8;font-weight:600;',
    info: 'color:#38bdf8;font-weight:600;',
    success: 'color:#4ade80;font-weight:600;',
    warn: 'color:#fb923c;font-weight:600;',
    error: 'color:#f87171;font-weight:600;',
    context: 'color:#a78bfa;font-weight:700;background:#1e1b4b;padding:1px 4px;border-radius:3px;',
    trace: 'color:#f0abfc;font-weight:700;background:#4a044e;padding:1px 4px;border-radius:3px;',
    ended: 'color:#f87171;font-weight:600;',
    dim: 'color:#475569;',
}

const ICONS: Record<LogLevel, string> = {
    debug: '[⬡ DEBUG  ]',
    info: '[◈ INFO   ]',
    success: '[◉ SUCCESS]',
    warn: '[⚠ WARN   ]',
    error: '[✖ ERROR  ]',
    silent: '',
}

export interface LogEntry {
    level: LogLevel
    context: string
    message: string
    timestamp: string
    traceId?: string
    data?: unknown
}

export interface TraceRecord {
    traceId: string
    context: string
    startedAt: string
    endedAt: string
    durationMs: number
    status: 'ok' | 'error'
    entries: LogEntry[]
}

export interface LoggerOptions {
    context: string
    minLevel?: LogLevel
    capture?: boolean
    broadcast?: boolean
    _traceId?: string
    _history?: LogEntry[]
    _parent?: Logger
    _startedAt?: string
}

export class Logger {
    private readonly context: string
    private readonly minLevel: number
    private readonly capture: boolean
    private readonly broadcast: boolean
    private readonly traceId: string | undefined
    private readonly parent: Logger | undefined
    private readonly startedAt: string | undefined
    private readonly history: LogEntry[]
    private readonly traces: TraceRecord[] = []
    private ended = false
 
    constructor(options: LoggerOptions) {
        this.context = options.context
        this.capture = options.capture ?? false
        this.broadcast = options.broadcast ?? false
        this.traceId = options._traceId
        this.parent = options._parent
        this.startedAt = options._startedAt
        this.history = options._history ?? []
 
        const defaultLevel: LogLevel =
            typeof import.meta !== 'undefined' && import.meta.env?.DEV ? 'debug' : 'warn'
 
        this.minLevel = LEVELS[options.minLevel ?? defaultLevel]
    }
 
    debug(message: string, data?: unknown) { this._log('debug', message, data) }
    info(message: string, data?: unknown) { this._log('info', message, data) }
    success(message: string, data?: unknown) { this._log('success', message, data) }
    warn(message: string, data?: unknown) { this._log('warn', message, data) }
    error(message: string, data?: unknown) { this._log('error', message, data) }
 
    trace(externalTraceId?: string): Logger {
        const traceId = externalTraceId ?? this._generateTraceId()
        const startedAt = new Date().toISOString()
 
        return new Logger({
            context: this.context,
            minLevel: this._levelName(),
            capture: this.capture,
            broadcast: this.broadcast,
            _traceId: traceId,
            _history: [],
            _parent: this,
            _startedAt: startedAt,
        })
    }
 
    child(subContext: string): Logger {
        return new Logger({
            context: `${this.context} › ${subContext}`,
            minLevel: this._levelName(),
            capture: this.capture,
            broadcast: this.broadcast,
            _traceId: this.traceId,
            _history: this.history,
            _parent: this.parent,
            _startedAt: this.startedAt,
        })
    }
 
    end(status: 'ok' | 'error' = 'ok'): void {
        if (!this.traceId) {
            console.warn(`[Logger] end() llamado en un logger de módulo, no en un trace. Ignorado.`)
            return
        }
        if (this.ended) {
            console.warn(`[Logger] end() llamado más de una vez en trace #${this.traceId}. Ignorado.`)
            return
        }
 
        this.ended = true
        const endedAt = new Date().toISOString()
        const startedAt = this.startedAt ?? endedAt
        const durationMs = new Date(endedAt).getTime() - new Date(startedAt).getTime()
 
        const record: TraceRecord = {
            traceId: this.traceId,
            context: this.context,
            startedAt,
            endedAt,
            durationMs,
            status,
            entries: [...this.history],
        }
 
        this.parent?._receiveTrace(record)
 
        const icon = status === 'ok' ? '◎' : '✖'
        const color = status === 'ok' ? STYLES.success : STYLES.error
        console.log(
            `%c${icon} %c${this.context}%c #${this.traceId}%c  trace ended — ${durationMs}ms  [${status}]`,
            color,
            STYLES.context,
            STYLES.trace,
            STYLES.dim,
        )
    }
 
    time<T>(label: string, fn: (scoped: Logger) => T): T {
        const scoped = this.child(label)
        const start = performance.now()
        scoped.debug('starting')
        try {
            const result = fn(scoped)
            scoped.success(`done  ${performance.now() - start}ms`)
            return result
        } catch (err) {
            scoped.error(`failed  ${performance.now() - start}ms`, err)
            throw err
        }
    }
 
    timeAsync<T>(label: string, fn: (scoped: Logger) => Promise<T>): Promise<T> {
        const scoped = this.child(label)
        const start = performance.now()
        scoped.debug('starting')
        try {
            const result = await fn(scoped)
            scoped.success(`done  ${performance.now() - start}ms`)
            return result
        } catch (err) {
            scoped.error(`failed  ${performance.now() - start}ms`, err)
            throw err
        }
    }
 
    group(label: string, fn: () => void): void {
        const traceTag = this.traceId ? ` #${this.traceId}` : ''
        console.groupCollapsed(
            `%c${this.context}%c${traceTag}%c  ${label}`,
            STYLES.context,
            STYLES.trace,
            STYLES.dim,
        )
        fn()
        console.groupEnd()
    }
 
    getTraces(): ReadonlyArray<TraceRecord> {
        return this.traces
    }
 
    dumpTraces(): string {
        return JSON.stringify(this.traces, null, 2)
    }
 
    getFailedTraces(): ReadonlyArray<TraceRecord> {
        return this.traces.filter(t => t.status === 'error')
    }
 
    clearTraces(): void {
        this.traces.length = 0
    }
 
    getHistory(): ReadonlyArray<LogEntry> {
        return this.history
    }
 
    dumpHistory(): string {
        return JSON.stringify(this.history, null, 2)
    }
 
    getTraceId(): string | undefined {
        return this.traceId
    }
 
    _receiveTrace(record: TraceRecord): void {
        this.traces.push(record)
        TRACE_REGISTRY.register(record)
    }
 
    private _log(level: LogLevel, message: string, data?: unknown): void {
        if (this.ended) {
            console.warn(`%c[Logger] log ignorado — trace #${this.traceId} ya fue cerrado con end()`, STYLES.ended)
            return
        }
        if (LEVELS[level] < this.minLevel) return
 
        const timestamp = new Date().toISOString()
        const entry: LogEntry = {
            level,
            context: this.context,
            message,
            timestamp,
            ...(this.traceId !== undefined && { traceId: this.traceId }),
            ...(data !== undefined && { data }),
        }
 
        if (this.capture || this.traceId !== undefined) this.history.push(entry)
        if (this.broadcast) this._emit(entry)
 
        this._print(level, message, timestamp, data)
    }
 
    private _print(level: LogLevel, message: string, timestamp: string, data?: unknown): void {
        const icon = ICONS[level]
        const time = timestamp.slice(11, 23)
        const traceTag = this.traceId ? `#${this.traceId}` : ''
        const consoleFn = level === 'error' ? console.error
            : level === 'warn' ? console.warn
                : console.log
        const format = traceTag
            ? `%c${icon} %c${this.context}%c ${traceTag}%c  ${message}  %c${time}`
            : `%c${icon} %c${this.context}%c  ${message}  %c${time}`
        const styles = traceTag
            ? [STYLES[level], STYLES.context, STYLES.trace, '', STYLES.dim]
            : [STYLES[level], STYLES.context, '', STYLES.dim]
        if (data !== undefined) {
            consoleFn(format, ...styles, data)
        } else {
            consoleFn(format, ...styles)
        }
    }
 
    private _emit(entry: LogEntry): void {
        window.dispatchEvent(new CustomEvent('app:log', { detail: entry }))
    }
 
    private _levelName(): LogLevel {
        return (Object.keys(LEVELS) as LogLevel[])
            .find(k => LEVELS[k] === this.minLevel) ?? 'debug'
    }
 
    private _generateTraceId(): string {
        return Math.random().toString(16).slice(2, 10)
    }
}
 
export const GLOBAL_LOGGER = new Logger({ context: 'GLOBAL' })