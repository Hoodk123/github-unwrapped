import { weekdayOf, type Summary } from '../shared/summary.ts'

/** Wrapping paper printed from a year: one motif per day, bigger on busier days. */

export interface Inks { name: string; ground: string; ink: string; second: string; text: string }
export interface Print extends Inks { motif: string }

export const INKS: Inks[] = [
  { name: 'Pink', ground: '#ffb3d1', ink: '#f0442b', second: '#2336c9', text: '#32103d' },
  { name: 'Butter', ground: '#ffd94a', ink: '#2336c9', second: '#f0442b', text: '#32103d' },
  { name: 'Sky', ground: '#a9d8f5', ink: '#0c5b43', second: '#f0442b', text: '#32103d' },
  { name: 'Cobalt', ground: '#2336c9', ink: '#ffb3d1', second: '#ffd94a', text: '#fffafd' },
  { name: 'Pine', ground: '#0c5b43', ink: '#ffd94a', second: '#ffb3d1', text: '#fffafd' },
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

/** Blank cells before the first day, so columns line up with weekdays. */
export const offsetOf = (summary: Summary) =>
  summary.days.length ? weekdayOf(summary.days[0].date) : 0

/** Days run left to right in whole weeks, so each weekday keeps to its own columns. */
export function paper(summary: Summary, weeksAcross: number, fit: 'meet' | 'slice', print = printFor(summary.login)): string {
  const cols = weeksAcross * 7
  const offset = offsetOf(summary)
  const rows = Math.max(1, Math.ceil((offset + summary.days.length) / cols))
  const marks = summary.levels.map((level, i) => {
    const cell = i + offset
    const [col, row] = [cell % cols, Math.floor(cell / cols)]
    return `<g class="mark" style="--n:${col + row * 2}">${motif(print, level, col + 0.5, row + 0.5, (i % 3) * 15)}</g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${marks.join('')}</svg>`
}

/** Weeks per row that come closest to filling a box of this shape. */
export function weeksFor(width: number, height: number): number {
  return Math.max(1, Math.round(Math.sqrt((371 * width) / height) / 7))
}

/** A prize rosette, for the character the year earned. */
export function rosette(print: Print): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 13" aria-hidden="true">
    <path class="tail" d="M3 7L1.6 12.6L3.5 11.6L4.8 12.9L5.4 7Z" fill="${print.second}"/>
    <path class="tail" d="M7 7L8.4 12.6L6.5 11.6L5.2 12.9L4.6 7Z" fill="${print.ink}"/>
    <g class="rose"><path d="${petals(18, 0.9, 0.18)}" transform="translate(5 5)scale(4.7)" fill="${print.second}"/>
    <circle cx="5" cy="5" r="3.35" fill="#fffafd"/>
    <circle cx="5" cy="5" r="2.95" fill="none" stroke="${print.ink}" stroke-width=".16"/>
    <path d="${print.motif}" transform="translate(5 5)scale(2.1)" fill="${print.ink}"/>
    <circle cx="5" cy="5" r=".75" fill="#fffafd"/></g></svg>`
}

/** The jagged outline of a scrap of torn paper, as a CSS polygon. */
export function scrap(): string {
  const at = Array.from({ length: 7 }, (_, i) => {
    const a = (2 * Math.PI * i) / 7
    const r = 25 + Math.random() * 25
    return `${f(50 + r * Math.cos(a))}% ${f(50 + r * Math.sin(a))}%`
  })
  return `polygon(${at.join()})`
}
