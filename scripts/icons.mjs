// Disegna le icone dell'app e le salva in public come PNG.
import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const BACKGROUND = [14, 13, 18]
const VIOLET = [116, 67, 230]
const LIGHT = [185, 163, 255]
// x, y, larghezza, altezza, raggio, colore, su una griglia di 512
const SHAPES = [
  [120, 206, 32, 100, 12, VIOLET],
  [164, 166, 44, 180, 14, VIOLET],
  [304, 166, 44, 180, 14, VIOLET],
  [360, 206, 32, 100, 12, VIOLET],
  [208, 238, 96, 36, 0, LIGHT],
]
const SAMPLES = 4

function colorAt(px, py) {
  for (const [x, y, w, h, r, color] of SHAPES) {
    if (px < x || py < y || px >= x + w || py >= y + h) continue
    const dx = Math.max(x + r - px, px - (x + w - r), 0)
    const dy = Math.max(y + r - py, py - (y + h - r), 0)
    if (Math.hypot(dx, dy) <= r) return color
  }
  return BACKGROUND
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(size) {
  const step = 512 / size / SAMPLES
  const row = size * 3 + 1
  const pixels = Buffer.alloc(row * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0]
      for (let i = 0; i < SAMPLES ** 2; i++) {
        const color = colorAt((x * SAMPLES + (i % SAMPLES) + 0.5) * step, (y * SAMPLES + Math.floor(i / SAMPLES) + 0.5) * step)
        color.forEach((value, c) => (sum[c] += value))
      }
      sum.forEach((value, c) => (pixels[y * row + 1 + x * 3 + c] = Math.round(value / SAMPLES ** 2)))
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public', { recursive: true })
for (const size of [192, 512]) writeFileSync(`public/icon-${size}.png`, png(size))
