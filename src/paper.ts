import { weekdayOf, type Summary } from '../shared/summary.ts'

/** Wrapping paper printed from a year: one motif per day, bigger on busier days. */

export interface Print { ground: string; ink: string; second: string; motif: string }

const INKS = [
  { ground: '#ffb3d1', ink: '#f0442b', second: '#2336c9' },
  { ground: '#ffd94a', ink: '#2336c9', second: '#f0442b' },
  { ground: '#a9d8f5', ink: '#0c5b43', second: '#f0442b' },
  { ground: '#2336c9', ink: '#ffb3d1', second: '#ffd94a' },
  { ground: '#0c5b43', ink: '#ffd94a', second: '#ffb3d1' },
]

const f = (n: number) => +n.toFixed(3)

function star(points: number, inner: number): string {
  const at = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : 1
    const a = (Math.PI * i) / points - Math.PI / 2
    return `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`
  })
  return `M${at.join('L')}Z`
}

/** Scalloped shape: an arc bulging out between each pair of points on a ring. */
function petals(count: number, ring: number, bulge: number): string {
  const at = (i: number) => {
    const a = (2 * Math.PI * i) / count - Math.PI / 2
    return `${f(ring * Math.cos(a))} ${f(ring * Math.sin(a))}`
  }
  const arcs = Array.from({ length: count }, (_, i) => `A${bulge} ${bulge} 0 0 1 ${at(i + 1)}`)
  return `M${at(0)}${arcs.join('')}Z`
}

const MOTIFS = [petals(6, 0.78, 0.4), star(8, 0.55), petals(4, 0.7, 0.51), star(5, 0.5), petals(9, 0.86, 0.3)]

function hash(text: string): number {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

export function printFor(login: string): Print {
  const h = hash(login.toLowerCase())
  return { ...INKS[h % INKS.length], motif: MOTIFS[Math.floor(h / 64) % MOTIFS.length] }
}

export function motif(print: Print, level: number, x: number, y: number, turn = 0): string {
  if (level === 0) return `<circle cx="${x}" cy="${y}" r=".055" fill="${print.ink}"/>`
  if (level === 1) return `<circle cx="${x}" cy="${y}" r=".15" fill="${print.ink}"/>`
  const size = [0, 0, 0.27, 0.38, 0.49][level]
  const [body, heart] = level === 4 ? [print.second, print.ground] : [print.ink, print.ground]
  const centre = level > 2 ? `<circle r=".34" fill="${heart}"/>` : ''
  return `<g transform="translate(${x} ${y})rotate(${turn})scale(${size})"><path d="${print.motif}" fill="${body}"/>${centre}</g>`
}

/** Days run left to right in whole weeks, so each weekday keeps to its own columns. */
export function paper(summary: Summary, weeksAcross: number, fit: 'meet' | 'slice'): string {
  const print = printFor(summary.login)
  const cols = weeksAcross * 7
  const offset = summary.days.length ? weekdayOf(summary.days[0].date) : 0
  const rows = Math.max(1, Math.ceil((offset + summary.days.length) / cols))
  const marks = summary.levels.map((level, i) => {
    const cell = i + offset
    return motif(print, level, (cell % cols) + 0.5, Math.floor(cell / cols) + 0.5, (i % 3) * 15)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${marks.join('')}</svg>`
}

/** Weeks per row that come closest to filling a box of this shape. */
export function weeksFor(width: number, height: number): number {
  return Math.max(1, Math.round(Math.sqrt((371 * width) / height) / 7))
}

export async function poster(summary: Summary, isSample: boolean): Promise<Blob> {
  const print = printFor(summary.login)
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = print.ground
  ctx.fillRect(0, 0, 1080, 1920)

  const image = new Image()
  // Safari only rasterises an SVG that has its own pixel size.
  const svg = paper(summary, 2, 'meet').replace('<svg ', '<svg width="920" height="1640" ')
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  ctx.drawImage(image, 80, 60, 920, 1640)

  const caption = isSample ? `A sample ${summary.year}` : `@${summary.login}, ${summary.year}`
  const detail = `${summary.total.toLocaleString('en')} contributions`
  await document.fonts.load('80px "Bagel Fat One"')
  ctx.fillStyle = print.ink
  ctx.textAlign = 'center'
  let size = 84
  do ctx.font = `${size}px "Bagel Fat One"`
  while (ctx.measureText(caption).width > 940 && (size -= 4) > 30)
  ctx.fillText(caption, 540, 1794)
  ctx.font = '44px "Bagel Fat One"'
  ctx.fillText(detail, 540, 1856)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'))
}
