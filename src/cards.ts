import type { Summary } from '../shared/summary.ts'
import { indexOfMax, monthDay, MONTHS, num, plural, WEEKDAYS } from './dates.ts'
import { INKS, paper, printFor, rosette, type Print } from './paper.ts'

/** Story-sized images (1080 by 1920) to save or share. */

export const CARDS = { stats: 'Stats', character: 'Character', paper: 'Paper' } as const
export type Card = keyof typeof CARDS

const W = 1080
const H = 1920
const DISPLAY = '"Bagel Fat One"'
const TEXT = '"Onest Variable"'
const PLUM = '#32103d'
const TISSUE = '#fffafd'

async function draw(ctx: CanvasRenderingContext2D, svg: string, x: number, y: number, w: number, h: number) {
  const image = new Image()
  // Safari only rasterises an SVG that has its own pixel size.
  const sized = svg.replace('<svg ', `<svg width="${w}" height="${h}" `)
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`
  await image.decode()
  ctx.drawImage(image, x, y, w, h)
}

/** Set the largest size, up to a limit, at which the text fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number, size: number, font = DISPLAY): number {
  ctx.font = `${size}px ${font}`
  const fitted = Math.min(size, (size * width) / ctx.measureText(text).width)
  ctx.font = `${fitted}px ${font}`
  return fitted
}

function wrapped(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, leading: number): number {
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && ctx.measureText(longer).width > width) {
      ctx.fillText(line, x, y)
      y += leading
      line = word
    } else line = longer
  }
  ctx.fillText(line, x, y)
  return y + leading
}

export function facts(s: Summary): [string, string][] {
  const rows: ([string, string] | null)[] = [
    ['Active days', `${s.activeDays} of ${s.days.length}`],
    s.streak && ['Longest streak', plural(s.streak.length, 'day')],
    s.busiest && ['Biggest day', `${monthDay(s.busiest.date)} (${num(s.busiest.count)})`],
    ['Best month', MONTHS[indexOfMax(s.months)]],
    ['Favourite weekday', WEEKDAYS[indexOfMax(s.weekdays)]],
    s.languages.length ? ['Top language', s.languages[0].name] : null,
  ]
  return rows.filter((row) => row !== null)
}

async function stats(ctx: CanvasRenderingContext2D, s: Summary, print: Print, who: string) {
  await draw(ctx, paper(s, 2, 'slice', print), 0, 0, W, H)
  const [left, top, right, bottom, cut] = [90, 150, W - 90, H - 150, 190]
  ctx.beginPath()
  ctx.moveTo(left + cut, top)
  ctx.lineTo(right - cut, top)
  ctx.lineTo(right, top + cut)
  ctx.lineTo(right, bottom)
  ctx.lineTo(left, bottom)
  ctx.lineTo(left, top + cut)
  ctx.closePath()
  ctx.fillStyle = TISSUE
  ctx.fill()
  ctx.beginPath()
  ctx.arc(W / 2, top + 85, 34, 0, 7)
  ctx.lineWidth = 16
  ctx.strokeStyle = '#f0442b'
  ctx.stroke()

  const x = left + 75
  const width = right - left - 150
  ctx.fillStyle = PLUM
  fit(ctx, who, width, 60)
  ctx.fillText(who, x, top + 270)

  const total = num(s.total)
  ctx.fillStyle = '#2336c9'
  const size = fit(ctx, total, width, 330)
  const baseline = top + 320 + size * 0.76
  ctx.fillText(total, x - 6, baseline)
  ctx.fillStyle = PLUM
  ctx.font = `68px ${DISPLAY}`
  ctx.fillText(s.total === 1 ? 'contribution' : 'contributions', x, baseline + 88)

  const rows = facts(s)
  const last = bottom - 215
  const first = baseline + 205
  const gap = Math.min(104, (last - first) / Math.max(1, rows.length - 1))
  rows.forEach(([label, value], i) => {
    const y = first + i * gap
    ctx.textAlign = 'left'
    ctx.font = `400 40px ${TEXT}`
    ctx.fillText(label, x, y)
    const room = width - ctx.measureText(label).width - 40
    ctx.textAlign = 'right'
    ctx.font = `700 44px ${TEXT}`
    if (ctx.measureText(value).width > room) fit(ctx, value, room, 44, TEXT)
    ctx.fillText(value, right - 75, y)
  })
  ctx.textAlign = 'left'

  ctx.fillStyle = PLUM
  ctx.fillRect(left, bottom - 150, right - left, 150)
  ctx.fillStyle = TISSUE
  fit(ctx, s.character.name, width, 74)
  ctx.fillText(s.character.name, x, bottom - 50)
}

async function character(ctx: CanvasRenderingContext2D, s: Summary, print: Print, who: string) {
  await draw(ctx, rosette(print), 165, 110, 750, 975)
  ctx.fillStyle = print.text
  ctx.font = `60px ${DISPLAY}`
  fit(ctx, who, 900, 60)
  ctx.fillText(who, 90, 1210)
  ctx.font = `150px ${DISPLAY}`
  const longest = Math.max(...s.character.name.split(' ').map((w) => ctx.measureText(w).width))
  if (longest > 900) ctx.font = `${(150 * 900) / longest}px ${DISPLAY}`
  const next = wrapped(ctx, s.character.name, 84, 1375, 910, 142)
  ctx.font = `500 48px ${TEXT}`
  wrapped(ctx, s.character.reason, 90, next - 48, 900, 66)
}

async function plain(ctx: CanvasRenderingContext2D, s: Summary, print: Print, who: string) {
  await draw(ctx, paper(s, 2, 'meet', print), 80, 60, 920, 1640)
  ctx.fillStyle = print.text
  ctx.textAlign = 'center'
  fit(ctx, who, 940, 84)
  ctx.fillText(who, W / 2, 1794)
  ctx.font = `44px ${DISPLAY}`
  ctx.fillText(plural(s.total, 'contribution'), W / 2, 1856)
}

const DRAW = { stats, character, paper: plain }

export async function card(s: Summary, kind: Card, ink: number, isSample: boolean): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const print = { ...printFor(s.login), ...INKS[ink] }
  ctx.fillStyle = print.ground
  ctx.fillRect(0, 0, W, H)
  await Promise.all([`60px ${DISPLAY}`, `400 40px ${TEXT}`, `700 40px ${TEXT}`].map((font) => document.fonts.load(font)))
  await DRAW[kind](ctx, s, print, isSample ? `A sample ${s.year}` : `@${s.login}, ${s.year}`)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'))
}
