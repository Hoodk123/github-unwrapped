import type { Summary } from '../shared/summary.ts'
import { card, type Card } from './cards.ts'
import { monthDay, num, plural, WEEKDAYS } from './dates.ts'
import { offsetOf, printFor, scrap } from './paper.ts'
import { pile } from './pile.ts'
import { pickMonth, pickWeekday } from './sheets.ts'
import { sound } from './sound.ts'
import { calm } from './tear.ts'

/** What a sheet does once it is on top: its motion, and its reply to touch. */
export interface Live { stop?: () => void; image?: File }

const COLOURS = ['#f0442b', '#2336c9', '#ffb3d1', '#0c5b43', '#fffafd']

/** Throw small pieces from a point and let them fall. */
function toss(x: number, y: number, count: number, power: number, make: (piece: HTMLElement, i: number) => void) {
  if (calm.matches) return
  const layer = document.createElement('div')
  layer.className = 'tossed'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  const flights = Array.from({ length: count }, (_, i) => {
    const piece = document.createElement('i')
    make(piece, i)
    layer.append(piece)
    const angle = Math.random() * Math.PI * 2
    const speed = power * (0.35 + Math.random() * 0.65)
    const dx = Math.cos(angle) * speed
    const up = Math.sin(angle) * speed - power * 0.45
    const spin = Math.random() * 900 - 450
    return piece.animate([
      { transform: `translate(${x}px, ${y}px) scale(.3)`, easing: 'cubic-bezier(.1,.7,.4,1)' },
      { transform: `translate(${x + dx * 0.7}px, ${y + up}px) rotate(${spin * 0.5}deg)`, offset: 0.35, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${x + dx * 1.3}px, ${innerHeight + 80}px) rotate(${spin}deg)` },
    ], { duration: 1300 + Math.random() * 900, fill: 'both' }).finished
  })
  void Promise.allSettled(flights).then(() => layer.remove())
}

/** Bits of paper that fly off the tear. */
export function scraps(ground: string) {
  for (const share of [0.2, 0.5, 0.8]) {
    toss(innerWidth / 2, innerHeight * share, 9, 190, (piece, i) => {
      piece.style.background = i % 3 ? ground : '#fffafd'
      piece.style.clipPath = scrap()
    })
  }
}

function countUp(el: HTMLElement, to: number) {
  if (calm.matches) return
  const start = performance.now()
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, now - start) / 1500)
    el.textContent = num(Math.round(to * (1 - (1 - t) ** 4)))
    if (t < 1 && el.isConnected) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function wobble(el: Element) {
  if (calm.matches) return
  el.animate([{ rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }],
    { duration: 600, easing: 'ease-out' })
}

/** Shapes on the paper turn as a finger or mouse passes over them. */
function ticklish(sheet: HTMLElement) {
  let lastNote = 0
  sheet.addEventListener('pointermove', (e) => {
    const mark = document.elementFromPoint(e.clientX, e.clientY)?.closest('.wrap .mark')
    if (!mark || calm.matches || mark.getAnimations().some((a) => a.id === 'tickle')) return
    mark.animate([{ rotate: '0deg', scale: 1 }, { rotate: '180deg', scale: 1.7 }, { rotate: '360deg', scale: 1 }],
      { duration: 750, easing: 'ease-out', id: 'tickle' })
    if (e.timeStamp - lastNote > 180) {
      lastNote = e.timeStamp
      sound.pluck(Math.floor((e.clientX / innerWidth) * 6))
    }
  })
}

function picker(sheet: HTMLElement, describe: (i: number) => string) {
  const detail = sheet.querySelector('.detail')!
  sheet.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-pick]')
    if (!button) return
    sheet.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
    const i = Number(button.dataset.pick)
    detail.textContent = describe(i)
    wobble(button.firstElementChild!)
    sound.pluck(i)
  })
}

function quiz(sheet: HTMLElement, s: Summary) {
  sheet.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('[data-guess]')
    if (!button) return
    const best = s.languages[0].name
    const right = button.dataset.guess === best
    const heading = sheet.querySelector<HTMLElement>('.answer h2')!
    heading.textContent = right ? `Yes, ${best}` : `Not quite. It’s ${best}`
    sheet.classList.replace('asking', 'answered')
    heading.focus({ preventScroll: true })
    sound.pluck(right ? 5 : 0)
    if (right) {
      toss(innerWidth / 2, innerHeight / 2, 40, 380, (piece, i) => {
        piece.style.background = COLOURS[i % COLOURS.length]
        piece.style.clipPath = scrap()
      })
    }
  })
}

function explorer(sheet: HTMLElement, s: Summary) {
  const slider = sheet.querySelector<HTMLInputElement>('input')!
  const found = sheet.querySelector('.found')!
  const svg = sheet.querySelector('svg')!
  const marks = [...svg.querySelectorAll('.mark')]
  const offset = offsetOf(s)
  const spot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  spot.setAttribute('r', '.72')
  spot.setAttribute('class', 'spot')
  svg.append(spot)

  function look() {
    const i = Number(slider.value)
    const cell = i + offset
    const { date, count } = s.days[i]
    const text = `${WEEKDAYS[cell % 7]}, ${monthDay(date)}: ${count ? plural(count, 'contribution') : 'a day off'}`
    found.textContent = text
    slider.setAttribute('aria-valuetext', text)
    spot.style.transform = `translate(${(cell % 14) + 0.5}px, ${Math.floor(cell / 14) + 0.5}px)`
    if (!calm.matches) marks[i].animate([{ scale: 1 }, { scale: 1.9 }, { scale: 1 }], { duration: 400, easing: 'ease-out' })
  }
  slider.addEventListener('input', () => {
    look()
    if (s.levels[Number(slider.value)] > 2) sound.pluck(s.levels[Number(slider.value)] + 1)
  })
  svg.addEventListener('click', (e) => {
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    const [col, row] = [Math.floor(at.x), Math.floor(at.y)]
    const i = row * 14 + col - offset
    if (col < 0 || col > 13 || i < 0 || i >= s.days.length) return
    slider.value = String(i)
    look()
    sound.pluck(s.levels[i])
  })
  look()
}

function maker(sheet: HTMLElement, s: Summary, isSample: boolean, live: Live) {
  const form = sheet.querySelector('form')!
  const image = sheet.querySelector('img')!
  const share = sheet.querySelector<HTMLButtonElement>('[data-action=share]')!
  const status = sheet.querySelector('[role=status]')!
  let turn = 0
  let url = ''

  async function make() {
    const mine = ++turn
    const choice = new FormData(form)
    const kind = choice.get('card') as Card
    try {
      const blob = await card(s, kind, Number(choice.get('ink')), isSample)
      if (mine !== turn) return
      live.image = new File([blob], `${s.login}-${s.year}-${kind}.png`, { type: 'image/png' })
      URL.revokeObjectURL(url)
      url = URL.createObjectURL(blob)
      image.src = url
      image.alt = `${kind} card for ${isSample ? 'a sample year' : `@${s.login}`}, ${s.year}`
      status.textContent = ''
      share.hidden = !navigator.canShare?.({ files: [live.image] })
      form.classList.toggle('sharable', !share.hidden)
      if (!calm.matches) image.animate([{ rotate: '-5deg', scale: 0.92 }, { rotate: '1.5deg', scale: 1.01 }, { rotate: '0deg', scale: 1 }], { duration: 420, easing: 'ease-out' })
    } catch {
      if (mine === turn) status.textContent = 'The image couldn’t be made. Take a screenshot instead.'
    }
  }
  form.addEventListener('change', () => void make())
  void make()
  live.stop = () => {
    turn++
    URL.revokeObjectURL(url)
  }
}

export function mount(sheet: HTMLElement, s: Summary | null, isSample: boolean): Live {
  const live: Live = {}
  const is = (id: string) => sheet.classList.contains(id)
  if (is('landing') || is('cover')) ticklish(sheet)
  if (!s) return live

  if (is('total')) {
    countUp(sheet.querySelector('.huge')!, s.total)
    live.stop = pile(sheet.querySelector('canvas')!, sheet.querySelector('h2')!, s)
  }
  if (is('busiest')) {
    const bloom = sheet.querySelector<HTMLElement>('.bloom')!
    const shape = printFor(s.login).motif
    bloom.addEventListener('click', () => {
      const box = bloom.getBoundingClientRect()
      const [x, y] = [Math.min(innerWidth * 0.8, box.x + box.width / 2), box.y + box.height / 2]
      toss(x, y, Math.min(120, s.busiest!.count), 420, (piece, i) => {
        piece.innerHTML = `<svg viewBox="-1 -1 2 2"><path d="${shape}" fill="${COLOURS[i % COLOURS.length]}"/></svg>`
      })
      wobble(bloom.firstElementChild!)
      sound.pluck(5)
    })
  }
  if (is('months')) picker(sheet, (i) => pickMonth(s, i))
  if (is('weekdays')) picker(sheet, (i) => pickWeekday(s, i))
  if (is('languages')) quiz(sheet, s)
  if (is('explore')) explorer(sheet, s)
  if (is('cards')) maker(sheet, s, isSample, live)
  return live
}
