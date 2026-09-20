import { describe, expect, it } from "vitest"
import { createPinCredential, isValidPinFormat, lockoutMs, verifyPin } from "./pin.crypto"

describe("createPinCredential", () => {
    it("no guarda el PIN en claro", async () => {
        const credential = await createPinCredential("1234")
        const serialized = JSON.stringify(credential)

        expect(serialized).not.toContain("1234")
        expect(credential.hashAlgorithm).toBe("SHA-256")
        expect(credential.iterations).toBeGreaterThanOrEqual(100_000)
    })

    it("usa una sal distinta en cada credencial", async () => {
        const first = await createPinCredential("1234")
        const second = await createPinCredential("1234")

        expect(first.salt).not.toBe(second.salt)
        // Con sales distintas, el mismo PIN produce resultados distintos.
        expect(first.hash).not.toBe(second.hash)
    })

    it("usa una sal de al menos 16 bytes", async () => {
        const { salt } = await createPinCredential("1234")
        expect(atob(salt).length).toBeGreaterThanOrEqual(16)
    })
})

describe("verifyPin", () => {
    it("acepta el PIN correcto", async () => {
        const credential = await createPinCredential("4821")
        expect(await verifyPin("4821", credential)).toBe(true)
    })

    it("rechaza un PIN incorrecto", async () => {
        const credential = await createPinCredential("4821")
        expect(await verifyPin("4822", credential)).toBe(false)
        expect(await verifyPin("48210", credential)).toBe(false)
    })
})

describe("isValidPinFormat", () => {
    it("acepta de cuatro a seis dígitos", () => {
        expect(isValidPinFormat("1234")).toBe(true)
        expect(isValidPinFormat("123456")).toBe(true)
    })

    it("rechaza longitudes fuera de rango y caracteres no numéricos", () => {
        expect(isValidPinFormat("123")).toBe(false)
        expect(isValidPinFormat("1234567")).toBe(false)
        expect(isValidPinFormat("12a4")).toBe(false)
    })
})

describe("lockoutMs", () => {
    it("no hace esperar en los primeros intentos", () => {
        expect(lockoutMs(1)).toBe(0)
        expect(lockoutMs(3)).toBe(0)
    })

    it("crece con cada intento fallido y tiene tope", () => {
        expect(lockoutMs(4)).toBe(5_000)
        expect(lockoutMs(5)).toBe(15_000)
        expect(lockoutMs(6)).toBe(45_000)
        expect(lockoutMs(20)).toBe(300_000)
    })
})
