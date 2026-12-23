import { writeFile, mkdir } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'

const deep = '#213A36'
const gold = '#C9A86A'
const light = '#F7F6F2'

const mark = (color, spine) => `
  <path d="M14 21.5c6.4 0 12.6 1.9 18 5.7v20.6c-5.4-3.4-11.6-5.2-18-5.2z" fill="${color}"/>
  <path d="M50 21.5c-6.4 0-12.6 1.9-18 5.7v20.6c5.4-3.4 11.6-5.2 18-5.2z" fill="${color}" opacity="0.82"/>
  <path d="M32 27.2v20.6" stroke="${spine}" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="32" cy="14.5" r="3.4" fill="${color}"/>`

const tile = (size, padding = 0, radius = 14) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${deep}"/>
  <g transform="translate(${padding} ${padding}) scale(${(64 - padding * 2) / 64})">${mark(gold, deep)}</g>
</svg>`

const transparentMark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${mark('currentColor', 'var(--verbum-spine, #F7F6F2)')}</svg>`

const render = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()

await mkdir('public', { recursive: true })
await writeFile('public/favicon.svg', tile(64))
await writeFile('public/logo.svg', tile(512))
await writeFile('public/pwa-192.png', render(tile(192), 192))
await writeFile('public/pwa-512.png', render(tile(512), 512))
await writeFile('public/pwa-maskable-512.png', render(tile(512, 10, 0), 512))
await writeFile('public/apple-touch-icon.png', render(tile(180, 4, 0), 180))
await writeFile('public/favicon-32.png', render(tile(32), 32))
await writeFile('src/assets/mark.svg', transparentMark)
const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${light}"/><g transform="translate(470 155) scale(4)">${mark(deep, light)}</g><text x="600" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="72" fill="${deep}">Verbum</text></svg>`
await writeFile('public/og-image.png', render(splash, 1200))
console.log('ícones gerados')
