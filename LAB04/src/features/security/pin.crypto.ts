import CryptoJS from "crypto-js"

/**
 * Derivación del PIN (RF13), versión nativa.
 *
 * El PIN no se guarda. Se almacena el resultado de PBKDF2 (HMAC-SHA-256)
 * junto a una sal aleatoria y el número de iteraciones. La Web Crypto API
 * no existe en React Native, así que la derivación usa crypto-js y la sal
 * proviene de expo-crypto (con reserva en globalThis.crypto para entornos
 * de prueba).
 */

const SALT_BYTES = 16
const ITERATIONS = 310_000
const HASH = "SHA-256"
const KEY_WORDS = 256 / 32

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

async function randomBytes(length: number): Promise<Uint8Array> {
    try {
        const { getRandomBytesAsync } = await import("expo-crypto")
        return await getRandomBytesAsync(length)
    } catch {
        // Entorno sin expo-crypto (p. ej. pruebas en Node).
        const bytes = new Uint8Array(length)
        globalThis.crypto.getRandomValues(bytes)
        return bytes
    }
}

function toWordArray(bytes: Uint8Array): CryptoJS.lib.WordArray {
    const words: number[] = []
    for (let i = 0; i < bytes.length; i++) {
        words[i >>> 2] |= bytes[i] << (24 - (i % 4) * 8)
    }
    return CryptoJS.lib.WordArray.create(words, bytes.length)
}

function derive(pin: string, saltB64: string, iterations: number): string {
    const salt = CryptoJS.enc.Base64.parse(saltB64)
    const key = CryptoJS.PBKDF2(pin, salt, {
        keySize: KEY_WORDS,
        iterations,
        hasher: CryptoJS.algo.SHA256,
    })
    return key.toString(CryptoJS.enc.Base64)
}

export async function createPinCredential(pin: string): Promise<PinCredential> {
    const saltBytes = await randomBytes(SALT_BYTES)
    const salt = toWordArray(saltBytes).toString(CryptoJS.enc.Base64)
    return {
        hash: derive(pin, salt, ITERATIONS),
        salt,
        iterations: ITERATIONS,
        hashAlgorithm: HASH,
    }
}

export async function verifyPin(pin: string, credential: PinCredential): Promise<boolean> {
    const candidate = derive(pin, credential.salt, credential.iterations)
    return timingSafeEqual(candidate, credential.hash)
}

/** Comparación de tiempo constante, para no filtrar cuántos bytes coinciden. */
function timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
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
