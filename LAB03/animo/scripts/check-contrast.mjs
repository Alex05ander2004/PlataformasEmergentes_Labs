/**
 * Comprueba el contraste de los pares de color de la interfaz (RNF7, RNF8).
 *
 * Lee los valores directamente de `src/app/theme/tokens.css`, de modo que si
 * alguien cambia un color y rompe el mínimo de 4.5:1, la comprobación falla.
 *
 *   npm run contraste
 */

import { readFile } from "node:fs/promises"
import path from "node:path"

const TOKENS = path.resolve(import.meta.dirname, "..", "src", "app", "theme", "tokens.css")

/** Mínimo de la WCAG 2.2 para texto normal (criterio 1.4.3, nivel AA). */
const MIN_RATIO = 4.5

function parseHex(hex) {
    const value = hex.replace("#", "")
    const full = value.length === 3 ? [...value].map(c => c + c).join("") : value
    return [0, 2, 4].map(offset => parseInt(full.slice(offset, offset + 2), 16) / 255)
}

function relativeLuminance(hex) {
    const [r, g, b] = parseHex(hex).map(channel =>
        channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(foreground, background) {
    const a = relativeLuminance(foreground)
    const b = relativeLuminance(background)
    const [light, dark] = a > b ? [a, b] : [b, a]
    return (light + 0.05) / (dark + 0.05)
}

/** Extrae los tokens de un bloque de la hoja de estilos. */
function readTokens(css, selector) {
    const start = css.indexOf(selector)
    if (start === -1) throw new Error(`No se encontró el bloque ${selector}`)
    const block = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start))

    const tokens = {}
    for (const [, name, value] of block.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) {
        tokens[name] = value
    }
    return tokens
}

/** Pares que deben cumplir el mínimo: [texto, fondo, descripción]. */
const PAIRS = [
    ["--text", "--bg", "Texto del cuerpo sobre el fondo"],
    ["--text", "--bg-elevated", "Texto del cuerpo sobre una tarjeta"],
    ["--text-strong", "--bg-elevated", "Título sobre una tarjeta"],
    ["--text-muted", "--bg", "Texto secundario sobre el fondo"],
    ["--text-muted", "--bg-elevated", "Texto secundario sobre una tarjeta"],
    ["--text-muted", "--bg-sunken", "Texto secundario sobre una superficie hundida"],
    ["--primary-ink", "--primary", "Texto del botón principal"],
    ["--accent-ink", "--accent", "Texto del botón de acento"],
    ["--danger-ink", "--danger", "Texto del botón de borrado"],
    ["--danger", "--bg-elevated", "Mensaje de error sobre una tarjeta"],
    ["--text-strong", "--primary-soft", "Texto sobre el aviso informativo"],
    ["--text-strong", "--accent-soft", "Texto sobre el aviso de precaución"],
    ["--primary", "--bg-elevated", "Elemento activo de la barra de navegación"],
    // Cada nivel de ánimo con la tinta que usa encima.
    ...[1, 2, 3, 4, 5].map(level => [
        `--mood-${level}-ink`,
        `--mood-${level}`,
        `Número del día sobre el nivel ${level}`,
    ]),
]

const css = await readFile(TOKENS, "utf8")

const themes = [
    ["claro", readTokens(css, ":root {")],
    ["oscuro", readTokens(css, ':root[data-theme="dark"]')],
]

let failures = 0

for (const [name, tokens] of themes) {
    console.log(`\nTema ${name}`)

    for (const [foreground, background, description] of PAIRS) {
        const fg = tokens[foreground]
        const bg = tokens[background]
        if (!fg || !bg) {
            console.log(`  ?  ${description}: falta ${!fg ? foreground : background}`)
            failures++
            continue
        }

        const ratio = contrast(fg, bg)
        const ok = ratio >= MIN_RATIO
        if (!ok) failures++
        console.log(`  ${ok ? "✓" : "✗"}  ${ratio.toFixed(2)}:1  ${description}`)
    }

    // El orden de la escala tiene que notarse también en escala de grises.
    const luminances = [1, 2, 3, 4, 5].map(level => relativeLuminance(tokens[`--mood-${level}`]))
    const monotonic = luminances.every((value, index) => index === 0 || value > luminances[index - 1])
    if (!monotonic) failures++
    console.log(
        `  ${monotonic ? "✓" : "✗"}  Luminancia creciente en la escala de ánimo: ` +
            luminances.map(value => value.toFixed(3)).join(" < "),
    )
}

if (failures > 0) {
    console.error(`\n${failures} comprobación(es) por debajo de ${MIN_RATIO}:1`)
    process.exit(1)
}

console.log(`\nTodos los pares superan ${MIN_RATIO}:1`)
