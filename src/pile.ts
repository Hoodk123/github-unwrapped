import type { Summary } from '../shared/summary.ts'
import { printFor } from './paper.ts'
import { sound } from './sound.ts'
import { calm } from './tear.ts'

interface Body { x: number; y: number; px: number; py: number; r: number; turn: number; big: boolean; colour: string }

/** One shape per active day drops in and piles up on the headline. Taps send them flying. */
export function pile(canvas: HTMLCanvasElement, floorOf: HTMLElement, s: Summary): () => void {
  const ctx = canvas.getContext('2d')!
  const shape = new Path2D(printFor(s.login).motif)
  const colours = ['#ffd94a', '#ffb3d1', '#f0442b', '#a9d8f5']
  const levels = s.levels.filter((level) => level > 0)
  let width = 0
  let floor = 0
  let frame = 0
  let quiet = 0
  let bodies: Body[] = []

  function measure() {
    const scale = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    const box = canvas.getBoundingClientRect()
    floor = Math.max(60, floorOf.getBoundingClientRect().top - box.top - 4)
    canvas.width = width * scale
    canvas.height = canvas.clientHeight * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  function fill() {
    // Big enough to cover about half the space above the headline.
    const weight = levels.reduce((sum, level) => sum + (0.6 + level * 0.15) ** 2, 0)
    const unit = Math.min(38, Math.sqrt((width * floor * 0.42) / (Math.PI * weight)))
    let y = 0
    bodies = levels.map((level, i) => {
      const r = unit * (0.6 + level * 0.15)
      const x = r + Math.random() * (width - 2 * r)
      y -= (r * r * 5) / width
      return { x, y: y - r, px: x, py: y - r, r, turn: Math.random() * 6, big: level === 4, colour: colours[i % 4] }
    })
  }

  function step(): number {
    let fastest = 0
    for (const b of bodies) {
      const vx = (b.x - b.px) * 0.985
      const vy = (b.y - b.py) * 0.985
      b.px = b.x
      b.py = b.y
      b.x += vx
      b.y += Math.min(vy + 0.42, 22)
      b.turn += vx / b.r
      fastest = Math.max(fastest, Math.abs(vx), Math.abs(vy))
    }
    for (let pass = 0; pass < 4; pass++) {
      bodies.sort((a, b) => a.x - a.r - (b.x - b.r))
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i]
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j]
          if (b.x - b.r > a.x + a.r) break
          const dx = b.x - a.x
          const dy = b.y - a.y
          const reach = a.r + b.r
          const gap = dx * dx + dy * dy
          if (gap >= reach * reach || gap === 0) continue
          const distance = Math.sqrt(gap)
          const push = ((reach - distance) / distance) * 0.5
          a.x -= dx * push
          a.y -= dy * push
          b.x += dx * push
          b.y += dy * push
        }
      }
      for (const b of bodies) {
        b.x = Math.min(width - b.r, Math.max(b.r, b.x))
        if (b.y > floor - b.r) {
          b.y = floor - b.r
          b.px += (b.x - b.px) * 0.2 // Rub against the floor.
        }
      }
    }
    return fastest
  }

  function paint() {
    ctx.clearRect(0, 0, width, canvas.height)
    for (const b of bodies) {
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.turn)
      ctx.scale(b.r, b.r)
      ctx.fillStyle = b.colour
      ctx.fill(shape)
      if (b.big) {
        ctx.fillStyle = '#2336c9'
        ctx.beginPath()
        ctx.arc(0, 0, 0.34, 0, 7)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  let last = 0
  let owed = 0
  function tick(now: number) {
    // Same speed on 60 and 120 Hz screens.
    owed = Math.min(owed + (last ? now - last : 16), 50)
    last = now
    let fastest = 0
    for (; owed >= 16; owed -= 16) {
      fastest = step()
      quiet = fastest < 0.75 ? quiet + 1 : 0
    }
    paint()
    frame = quiet < 40 ? requestAnimationFrame(tick) : 0
  }
  function wake() {
    quiet = 0
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }
  function settle() {
    for (let i = 0; i < 700; i++) step()
    paint()
  }

  function poke(e: MouseEvent) {
    if (calm.matches) return
    const box = canvas.getBoundingClientRect()
    const [x, y] = [e.clientX - box.left, e.clientY - box.top]
    if (y > floor) return
    for (const b of bodies) {
      const dx = b.x - x
      const dy = b.y - y
      const distance = Math.hypot(dx, dy) || 1
      const force = Math.max(0, 1 - distance / 190) * 24
      b.px -= (dx / distance) * force
      b.py -= (dy / distance) * force - force * 0.35
    }
    sound.pluck(Math.floor((x / width) * 6))
    wake()
  }

  function resize() {
    measure()
    if (calm.matches) settle()
    else wake()
  }

  measure()
  fill()
  if (calm.matches) settle()
  else wake()
  canvas.addEventListener('click', poke)
  addEventListener('resize', resize)
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('resize', resize)
  }
}
