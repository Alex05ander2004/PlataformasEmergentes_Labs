/**
 * Genera las capturas de pantalla del informe (sección III).
 *
 * ATENCIÓN: borra la base de datos local del navegador y la repuebla con
 * datos de ejemplo. No lo ejecutes sobre un perfil con registros propios.
 *
 * Usa el Chrome del sistema a través de puppeteer-core, así que no descarga
 * ningún navegador. Antes de ejecutarlo hay que levantar el servidor de
 * desarrollo con `npm run dev`, porque el script siembra datos de ejemplo
 * importando los módulos de `src/` que Vite sirve sin empaquetar.
 *
 *   npm run dev            (en otra terminal)
 *   npm run capturas
 *
 * Las imágenes quedan en `docs/capturas/`.
 */

import { mkdir, rm } from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import puppeteer from "puppeteer-core"

const BASE_URL = process.env.CAPTURE_URL ?? "http://localhost:5173"
const OUT_DIR = path.resolve(import.meta.dirname, "..", "docs", "capturas")

/** Tamaño de un teléfono corriente, con pantalla de densidad doble. */
const VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }

const CHROME_CANDIDATES = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]

function findBrowser() {
    const found = CHROME_CANDIDATES.find(candidate => candidate && existsSync(candidate))
    if (!found) {
        throw new Error(
            "No se encontró Chrome ni Edge. Indica la ruta con la variable CHROME_PATH.",
        )
    }
    return found
}

/* ── Datos de ejemplo ──────────────────────────────────────────────────── */

/**
 * Cinco semanas de registros con una evolución creíble: un arranque flojo,
 * una mejora progresiva y un par de días sin registrar. El ejercicio aparece
 * en los días mejores, para que el resumen tenga algo que mostrar.
 */
const DEMO_DAYS = [
    { ago: 34, level: 2, tags: ["trabajo", "dormir"] },
    { ago: 33, level: 2, tags: ["trabajo"] },
    { ago: 32, level: 1, tags: ["trabajo", "dormir"], note: "Semana cargada, dormí poco." },
    { ago: 31, level: 3, tags: ["familia"] },
    { ago: 30, level: 2, tags: ["estudio"] },
    { ago: 28, level: 3, tags: ["ocio", "amistades"] },
    { ago: 27, level: 3, tags: ["estudio"] },
    { ago: 26, level: 2, tags: ["trabajo"] },
    { ago: 25, level: 4, tags: ["ejercicio", "amistades"] },
    { ago: 24, level: 3, tags: ["estudio", "alimentación"] },
    { ago: 23, level: 3, tags: ["trabajo"] },
    { ago: 21, level: 4, tags: ["ejercicio", "ocio"], note: "Salí a correr temprano y el día cundió." },
    { ago: 20, level: 4, tags: ["familia"] },
    { ago: 19, level: 3, tags: ["estudio"] },
    { ago: 18, level: 2, tags: ["trabajo", "dormir"] },
    { ago: 17, level: 3, tags: ["alimentación"] },
    { ago: 16, level: 4, tags: ["ejercicio"] },
    { ago: 15, level: 4, tags: ["amistades", "ocio"] },
    { ago: 14, level: 5, tags: ["ejercicio", "familia"], note: "Caminata larga con mi hermana." },
    { ago: 12, level: 3, tags: ["estudio"] },
    { ago: 11, level: 4, tags: ["ejercicio"] },
    { ago: 10, level: 3, tags: ["trabajo"] },
    { ago: 9, level: 4, tags: ["ocio"] },
    { ago: 8, level: 5, tags: ["ejercicio", "amistades"] },
    { ago: 7, level: 4, tags: ["familia"] },
    { ago: 6, level: 3, tags: ["estudio", "dormir"] },
    { ago: 5, level: 4, tags: ["ejercicio"] },
    { ago: 4, level: 4, tags: ["trabajo"] },
    { ago: 3, level: 5, tags: ["ejercicio", "ocio"], note: "Terminé el laboratorio y me quedé tranquilo." },
    { ago: 2, level: 4, tags: ["amistades"] },
    { ago: 1, level: 4, tags: ["estudio"] },
    { ago: 0, level: 4, tags: ["estudio", "ejercicio"], note: "Mañana tranquila, avancé con el informe." },
    { ago: 0, level: 5, tags: ["amistades"], hour: 19 },
]

/* ── Utilidades ────────────────────────────────────────────────────────── */

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))

/** Espera a que la base esté abierta y la interfaz principal montada. */
async function waitForApp(page) {
    await page.waitForFunction(
        () => document.querySelector("nav") !== null || document.querySelector("h1") !== null,
        { timeout: 30_000 },
    )
    await wait(600)
}

/** Pulsa el primer elemento cuyo texto contenga `text`. */
async function clickByText(page, text, selector = "button") {
    const clicked = await page.evaluate(
        (needle, sel) => {
            const element = [...document.querySelectorAll(sel)].find(candidate =>
                candidate.textContent?.trim().includes(needle),
            )
            if (!element) return false
            element.click()
            return true
        },
        text,
        selector,
    )
    if (!clicked) throw new Error(`No se encontró un "${selector}" con el texto "${text}"`)
    await wait(500)
}

async function goto(page, hash) {
    await page.evaluate(route => {
        window.location.hash = route
        window.scrollTo(0, 0)
    }, hash)
    await wait(700)
}

async function shot(page, name) {
    /*
     * Los clics sintéticos dejan el anillo de foco visible, porque Chrome los
     * trata como navegación por teclado. Se quita el foco antes de capturar
     * para que la imagen muestre la pantalla tal como la ve quien toca.
     */
    await page.evaluate(() => document.activeElement?.blur())
    await wait(150)
    await page.screenshot({ path: path.join(OUT_DIR, `${name}.png`) })
    console.log(`  ✓ ${name}.png`)
}

/* ── Guion de capturas ─────────────────────────────────────────────────── */

async function main() {
    await rm(OUT_DIR, { recursive: true, force: true })
    await mkdir(OUT_DIR, { recursive: true })

    const browser = await puppeteer.launch({
        executablePath: process.env.CHROME_PATH ?? findBrowser(),
        headless: true,
        defaultViewport: VIEWPORT,
        args: ["--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"],
    })

    const page = await browser.newPage()
    await page.setViewport(VIEWPORT)

    console.log(`Abriendo ${BASE_URL}…`)
    await page.goto(BASE_URL, { waitUntil: "networkidle2", timeout: 60_000 })
    await waitForApp(page)

    console.log("Sembrando datos de ejemplo…")
    await page.evaluate(async days => {
        const { MOOD_REPO } = await import("/src/repositories/mood.repo.service.ts")
        const { BREATHING_REPO } = await import("/src/repositories/breathing.repo.service.ts")
        const { SETTINGS_REPO } = await import("/src/repositories/settings.repo.service.ts")
        const { MoodEntry } = await import("/src/entities/mood-entry.entity.ts")
        const { BreathingSession } = await import("/src/entities/breathing-session.entity.ts")
        const { SETTING_KEYS } = await import("/src/entities/app-setting.entity.ts")

        await MOOD_REPO.clear()
        await BREATHING_REPO.clear()
        await SETTINGS_REPO.clear()

        for (const day of days) {
            const entry = new MoodEntry()
            const when = new Date()
            when.setDate(when.getDate() - day.ago)
            when.setHours(day.hour ?? 9, 15, 0, 0)
            entry.recordedAt = when
            entry.level = day.level
            entry.note = day.note ?? null
            entry.tagsRaw = JSON.stringify(day.tags)
            await MOOD_REPO.persist(entry)
        }

        for (const session of [
            { ago: 0, technique: "cyclic-sigh", planned: 300 },
            { ago: 1, technique: "box", planned: 180 },
            { ago: 3, technique: "box", planned: 300 },
        ]) {
            const row = new BreathingSession()
            const when = new Date()
            when.setDate(when.getDate() - session.ago)
            when.setHours(21, 5, 0, 0)
            row.startedAt = when
            row.technique = session.technique
            row.plannedSeconds = session.planned
            row.elapsedSeconds = session.planned
            row.completed = true
            await BREATHING_REPO.persist(row)
        }

        // El aviso inicial queda sin aceptar para poder capturarlo primero.
        await SETTINGS_REPO.write(SETTING_KEYS.theme, "light")
    }, DEMO_DAYS)

    await page.reload({ waitUntil: "networkidle2" })
    await waitForApp(page)

    console.log("Capturando pantallas…")

    // 1. Aviso inicial (RF15)
    await shot(page, "01-aviso-inicial")
    await clickByText(page, "Entiendo y quiero continuar")
    await waitForApp(page)

    // 2. Registro del ánimo (RF1–RF3)
    await goto(page, "#/today")
    await shot(page, "02-hoy-formulario")

    await page.evaluate(() => {
        const inputs = [...document.querySelectorAll('input[type="radio"]')]
        inputs[3]?.click()
        const tags = [...document.querySelectorAll('input[type="checkbox"]')]
        tags[3]?.click()
        tags[6]?.click()
        const note = document.querySelector("textarea")
        if (note) {
            const setter = Object.getOwnPropertyDescriptor(
                window.HTMLTextAreaElement.prototype,
                "value",
            ).set
            setter.call(note, "Día tranquilo. Salí a caminar por la tarde y dormí mejor.")
            note.dispatchEvent(new Event("input", { bubbles: true }))
        }
    })
    await wait(500)
    await shot(page, "03-hoy-formulario-completo")

    // 3. Registros del día
    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("registros"),
        )
        card?.scrollIntoView({ block: "center" })
    })
    await wait(600)
    await shot(page, "04-hoy-registros")

    // 4. Calendario mensual (RF5)
    await goto(page, "#/history")
    await shot(page, "05-historial-calendario")

    // 5. Día seleccionado y lista con filtro (RF6)
    await page.evaluate(() => {
        const cells = [...document.querySelectorAll('[role="gridcell"]')]
        const today = cells.filter(cell => !cell.getAttribute("aria-label")?.includes("sin registros"))
        today[today.length - 1]?.click()
    })
    await wait(700)
    await shot(page, "06-historial-dia")

    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("Todos los registros"),
        )
        card?.scrollIntoView({ block: "start" })
    })
    await wait(600)
    await shot(page, "07-historial-lista")

    // 6. Edición de un registro (RF4)
    await page.evaluate(() => {
        const entry = [...document.querySelectorAll("button")].find(button =>
            button.getAttribute("aria-label")?.includes("Abrir para editar"),
        )
        entry?.click()
    })
    await wait(800)
    await shot(page, "08-editar-registro")
    await page.evaluate(() => document.querySelector("dialog[open]")?.close())
    await wait(400)

    // 7. Gráfico y resumen (RF7, RF8)
    await goto(page, "#/stats")
    await shot(page, "09-resumen-grafico")

    await clickByText(page, "Mes en curso")
    await wait(700)
    await shot(page, "10-resumen-mes")

    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("Ánimo promedio"),
        )
        card?.scrollIntoView({ block: "start" })
    })
    await wait(600)
    await shot(page, "11-resumen-metricas")

    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("Actividades y días mejores"),
        )
        card?.scrollIntoView({ block: "center" })
    })
    await wait(600)
    await shot(page, "12-resumen-actividades")

    // 8. Respiración guiada (RF9–RF11)
    await goto(page, "#/breathe")
    await shot(page, "13-respirar-configuracion")

    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("Sesiones completadas"),
        )
        card?.scrollIntoView({ block: "center" })
    })
    await wait(600)
    await shot(page, "14-respirar-historial")

    await clickByText(page, "Comenzar sesión")
    // Dos segundos dentro de la fase de inhalación, con el círculo ya crecido.
    await wait(2200)
    await shot(page, "15-respirar-sesion")
    await clickByText(page, "Terminar")
    await wait(600)

    // 9. Ajustes y recordatorio (RF12)
    await goto(page, "#/settings")
    await shot(page, "16-ajustes-recordatorio")

    await page.evaluate(() => {
        const card = [...document.querySelectorAll("section")].find(section =>
            section.textContent?.includes("Tus datos"),
        )
        card?.scrollIntoView({ block: "center" })
    })
    await wait(600)
    await shot(page, "17-ajustes-datos")

    // 10. Confirmación de borrado (RF14)
    await clickByText(page, "Borrar todos los datos")
    await wait(800)
    await shot(page, "18-borrado-confirmacion")
    await page.evaluate(() => document.querySelector("dialog[open]")?.close())
    await wait(400)

    // 11. Creación del PIN y pantalla de bloqueo (RF13)
    await goto(page, "#/settings")
    await clickByText(page, "Configurar PIN")
    await wait(800)
    await shot(page, "19-crear-pin")
    await page.evaluate(() => document.querySelector("dialog[open]")?.close())
    await wait(400)

    await page.evaluate(async () => {
        const { SETTINGS_REPO } = await import("/src/repositories/settings.repo.service.ts")
        const { SETTING_KEYS } = await import("/src/entities/app-setting.entity.ts")
        const { createPinCredential } = await import("/src/features/security/pin.crypto.ts")
        await SETTINGS_REPO.write(SETTING_KEYS.pin, await createPinCredential("2468"))
    })
    await page.reload({ waitUntil: "networkidle2" })
    await waitForApp(page)

    await page.evaluate(() => {
        const keys = [...document.querySelectorAll("button")].filter(b => /^\d$/.test(b.textContent.trim()))
        keys.find(b => b.textContent.trim() === "2")?.click()
        keys.find(b => b.textContent.trim() === "4")?.click()
    })
    await wait(500)
    await shot(page, "20-bloqueo-pin")

    // Se retira el PIN para no dejar la base de pruebas bloqueada.
    await page.evaluate(async () => {
        const { SETTINGS_REPO } = await import("/src/repositories/settings.repo.service.ts")
        const { SETTING_KEYS } = await import("/src/entities/app-setting.entity.ts")
        await SETTINGS_REPO.remove(SETTING_KEYS.pin)
    })

    // 12. Tema oscuro, para mostrar que la paleta funciona en ambos modos
    await page.reload({ waitUntil: "networkidle2" })
    await waitForApp(page)
    await page.evaluate(async () => {
        const { SETTINGS_REPO } = await import("/src/repositories/settings.repo.service.ts")
        const { SETTING_KEYS } = await import("/src/entities/app-setting.entity.ts")
        await SETTINGS_REPO.write(SETTING_KEYS.theme, "dark")
    })
    await page.reload({ waitUntil: "networkidle2" })
    await waitForApp(page)
    await goto(page, "#/history")
    await shot(page, "21-tema-oscuro")

    await browser.close()
    console.log(`\nListo. Capturas en ${OUT_DIR}`)
}

main().catch(error => {
    console.error(error)
    process.exit(1)
})
