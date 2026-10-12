import type { TraceRecord } from "./logger"

class TraceRegistry {
    private index = new Map<string, TraceRecord[]>()

    register(record: TraceRecord): void {
        const existing = this.index.get(record.traceId) ?? []
        this.index.set(record.traceId, [...existing, record])
    }

    getTrace(traceId: string): TraceRecord[] {
        return this.index.get(traceId) ?? []
    }

    dump(traceId: string): string {
        return JSON.stringify(this.getTrace(traceId), null, 2)
    }
}

export const TRACE_REGISTRY = new TraceRegistry()
