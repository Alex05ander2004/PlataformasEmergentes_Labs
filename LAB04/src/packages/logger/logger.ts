import { TRACE_REGISTRY } from "./registry"

export type LogLevel = "debug" | "info" | "success" | "warn" | "error" | "silent"

const LEVELS: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    success: 2,
    warn: 3,
    error: 4,
    silent: 99,
}

const ICONS: Record<LogLevel, string> = {
    debug: "DEBUG",
    info: "INFO",
    success: "OK",
    warn: "WARN",
    error: "ERROR",
    silent: "",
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
    status: "ok" | "error"
    entries: LogEntry[]
}

export interface LoggerOptions {
    context: string
    minLevel?: LogLevel
    _traceId?: string
    _history?: LogEntry[]
    _parent?: Logger
    _startedAt?: string
}

/**
 * Logger con contexto, niveles y trazas agrupadas (flush al padre en end()).
 * Versión nativa: sale por la consola de Metro sin estilos CSS.
 */
export class Logger {
    private readonly context: string
    private readonly minLevel: number
    private readonly traceId: string | undefined
    private readonly parent: Logger | undefined
    private readonly startedAt: string | undefined
    private readonly history: LogEntry[]
    private readonly traces: TraceRecord[] = []
    private ended = false

    constructor(options: LoggerOptions) {
        this.context = options.context
        this.traceId = options._traceId
        this.parent = options._parent
        this.startedAt = options._startedAt
        this.history = options._history ?? []
        this.minLevel = LEVELS[options.minLevel ?? (__DEV__ ? "debug" : "warn")]
    }

    debug(message: string, data?: unknown) { this._log("debug", message, data) }
    info(message: string, data?: unknown) { this._log("info", message, data) }
    success(message: string, data?: unknown) { this._log("success", message, data) }
    warn(message: string, data?: unknown) { this._log("warn", message, data) }
    error(message: string, data?: unknown) { this._log("error", message, data) }

    /** Crea un logger de operación con traceId propio; end() hace flush al padre. */
    trace(externalTraceId?: string): Logger {
        return new Logger({
            context: this.context,
            minLevel: this._levelName(),
            _traceId: externalTraceId ?? Math.random().toString(16).slice(2, 10),
            _history: [],
            _parent: this,
            _startedAt: new Date().toISOString(),
        })
    }

    /** Sub-logger con contexto anidado dentro del mismo trace. */
    child(subContext: string): Logger {
        return new Logger({
            context: `${this.context} › ${subContext}`,
            minLevel: this._levelName(),
            _traceId: this.traceId,
            _history: this.history,
            _parent: this.parent,
            _startedAt: this.startedAt,
        })
    }

    /** Cierra el trace y lo registra en el padre. */
    end(status: "ok" | "error" = "ok"): void {
        if (!this.traceId || this.ended) return
        this.ended = true

        const endedAt = new Date().toISOString()
        const startedAt = this.startedAt ?? endedAt
        const record: TraceRecord = {
            traceId: this.traceId,
            context: this.context,
            startedAt,
            endedAt,
            durationMs: new Date(endedAt).getTime() - new Date(startedAt).getTime(),
            status,
            entries: [...this.history],
        }
        this.parent?._receiveTrace(record)
    }

    async timeAsync<T>(label: string, fn: (scoped: Logger) => Promise<T>): Promise<T> {
        const scoped = this.child(label)
        const start = Date.now()
        try {
            const result = await fn(scoped)
            scoped.success(`done ${Date.now() - start}ms`)
            return result
        } catch (err) {
            scoped.error("failed", err)
            throw err
        }
    }

    getTraces(): ReadonlyArray<TraceRecord> {
        return this.traces
    }

    getTraceId(): string | undefined {
        return this.traceId
    }

    /** Llamado por end() del trace hijo — no usar directamente. */
    _receiveTrace(record: TraceRecord): void {
        this.traces.push(record)
        TRACE_REGISTRY.register(record)
    }

    private _log(level: LogLevel, message: string, data?: unknown): void {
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
        if (this.traceId !== undefined) this.history.push(entry)

        const traceTag = this.traceId ? `#${this.traceId}` : ""
        const line = `[${ICONS[level]}] ${this.context}${traceTag} ${message}`
        const consoleFn =
            level === "error" ? console.error : level === "warn" ? console.warn : console.log
        if (data !== undefined) consoleFn(line, data)
        else consoleFn(line)
    }

    private _levelName(): LogLevel {
        return (Object.keys(LEVELS) as LogLevel[]).find(k => LEVELS[k] === this.minLevel) ?? "debug"
    }
}

export const GLOBAL_LOGGER = new Logger({ context: "GLOBAL" })
