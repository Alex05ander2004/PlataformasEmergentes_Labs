/**
 * Derivación del PIN (RF13).
 *
 * El PIN no se guarda. Se almacena el resultado de PBKDF2 junto a una sal
 * aleatoria y el número de iteraciones, siguiendo la recomendación de la
 * documentación de Pbkdf2Params: sal aleatoria de al menos 16 bytes, función
 * hash de la familia SHA-2 y tantas iteraciones como permita el rendimiento.
 * La sal no es secreta y puede guardarse al lado del resultado.
 */

const SALT_BYTES = 16
const ITERATIONS = 310_000
const HASH = "SHA-256"
const KEY_BITS = 256

export const PIN_MIN_LENGTH = 4
export const PIN_MAX_LENGTH = 6

export interface PinCredential {
    /** Resultado de la derivación, en base64. */
    hash: string
    /** Sal aleatoria, en base64. */
    salt: string
    iterations: number
    hashAlgorithm: string
}

function toBase64(bytes: ArrayBuffer): string {
    return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

function fromBase64(value: string): Uint8Array {
    return Uint8Array.from(atob(value), char => char.charCodeAt(0))
}

async function derive(pin: string, salt: Uint8Array, iterations: number, hash: string): Promise<ArrayBuffer> {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(pin),
        "PBKDF2",
        false,
        ["deriveBits"],
    )
    return crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: salt as BufferSource, iterations, hash },
        material,
        KEY_BITS,
    )
}

export async function createPinCredential(pin: string): Promise<PinCredential> {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
    const bits = await derive(pin, salt, ITERATIONS, HASH)
    return {
        hash: toBase64(bits),
        salt: toBase64(salt.buffer as ArrayBuffer),
        iterations: ITERATIONS,
        hashAlgorithm: HASH,
    }
}

export async function verifyPin(pin: string, credential: PinCredential): Promise<boolean> {
    const bits = await derive(
        pin,
        fromBase64(credential.salt),
        credential.iterations,
        credential.hashAlgorithm,
    )
    return timingSafeEqual(new Uint8Array(bits), fromBase64(credential.hash))
}

/** Comparación de tiempo constante, para no filtrar cuántos bytes coinciden. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) {
        diff |= a[i] ^ b[i]
    }
    return diff === 0
}

export function isValidPinFormat(pin: string): boolean {
    return new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin)
}

/**
 * Espera creciente tras intentos fallidos (decisión de diseño del informe).
 * Sin retraso en los tres primeros intentos, luego 5 s, 15 s, 45 s…
 * hasta un tope de cinco minutos.
 */
export const FREE_ATTEMPTS = 3
const BASE_LOCKOUT_MS = 5_000
const MAX_LOCKOUT_MS = 300_000

export function lockoutMs(failedAttempts: number): number {
    if (failedAttempts <= FREE_ATTEMPTS) return 0
    const step = failedAttempts - FREE_ATTEMPTS - 1
    return Math.min(MAX_LOCKOUT_MS, BASE_LOCKOUT_MS * 3 ** step)
}
