/**
 * Recursively resolves Firebase-style server timestamp markers `{" .sv": "timestamp"}`
 * or null/missing timestamps into UTC epoch milliseconds (`Date.now()`).
 * This allows ESP32 nodes without NTP to get accurate server-assigned UTC timestamps.
 */
export function resolveServerTimestamps(value: unknown, nowMs: number = Date.now()): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => resolveServerTimestamps(item, nowMs));
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (record['.sv'] === 'timestamp') {
      return nowMs;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) {
      out[k] = resolveServerTimestamps(v, nowMs);
    }
    return out;
  }
  return value;
}

export function coerceTimestampMs(value: unknown, fallbackMs: number = Date.now()): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.trunc(value);
  }
  if (typeof value === 'object' && value !== null && (value as Record<string, unknown>)['.sv'] === 'timestamp') {
    return fallbackMs;
  }
  return fallbackMs;
}
