import sharp from 'sharp'
import { readFileSync, mkdirSync } from 'node:fs'

mkdirSync('public/icons', { recursive: true })
const svg = readFileSync('public/favicon.svg')

// Maskable: el mismo dibujo reducido al 62 % sobre fondo sólido, para que
// nada importante caiga fuera de la zona segura del recorte.
const maskable = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="#2563eb"/>
  <g transform="translate(97,97) scale(4.97)">${svg.toString().replace(/<\?xml.*?\?>/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</g>
</svg>`)

await sharp(svg, { density: 512 }).resize(192, 192).png().toFile('public/icons/icon-192.png')
await sharp(svg, { density: 512 }).resize(512, 512).png().toFile('public/icons/icon-512.png')
await sharp(maskable, { density: 512 }).resize(512, 512).png().toFile('public/icons/icon-maskable-512.png')
console.log('iconos generados')
