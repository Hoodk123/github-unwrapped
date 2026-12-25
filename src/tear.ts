/** Rips a sheet down the middle. Progress runs from 0 (whole) to 1 (gone). */

export const calm = matchMedia('(prefers-reduced-motion: reduce)')

const pose = (side: number, t: number) =>
  `translateX(${side * t * 115}%) rotate(${side * t * 14}deg)`

function seam(): [string, string][] {
  const drift = Math.random() * 6 - 3
  return Array.from({ length: 41 }, (_, i) => {
    const y = i * 2.5
    const x = 50 + drift * Math.sin(i / 7) + (Math.random() - 0.5) * 2.2
    const fringe = 5 + Math.random() * 9
    return [`${x.toFixed(2)}% ${y}%`, `calc(${x.toFixed(2)}% + ${fringe.toFixed(1)}px) ${y}%`]
  })
}

export class Tear {
  #halves: HTMLElement[]
  #sheet: HTMLElement
  #progress = 0

  constructor(sheet: HTMLElement) {
    this.#sheet = sheet
    const edge = seam()
    this.#halves = [-1, 1].map((side) => {
      const corners = side < 0 ? '0% 100%, 0% 0%' : '100% 100%, 100% 0%'
      const half = document.createElement('div')
      half.className = 'half'
      half.setAttribute('aria-hidden', 'true')
      half.inert = true
      const copy = sheet.cloneNode(true) as HTMLElement
      copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
      // The left half keeps a white fringe where the paper's core shows.
      if (side < 0) {
        half.style.background = 'var(--tissue)'
        half.style.clipPath = `polygon(${edge.map(([, outer]) => outer).join()}, ${corners})`
      }
      // A copied canvas starts blank, and copied animations would start over.
      const drawn = sheet.querySelectorAll('canvas')
      copy.querySelectorAll('canvas').forEach((canvas, i) => {
        if (drawn[i].width && drawn[i].height) canvas.getContext('2d')!.drawImage(drawn[i], 0, 0)
      })
      copy.classList.add('still')
      copy.style.clipPath = `polygon(${edge.map(([inner, outer]) => (side < 0 ? inner : outer)).join()}, ${corners})`
      half.append(copy)
      sheet.after(half)
      copy.scrollTop = sheet.scrollTop
      return half
    })
    sheet.style.visibility = 'hidden'
  }

  set progress(t: number) {
    this.#progress = Math.min(1, Math.max(0, t))
    this.#halves.forEach((half, i) => {
      if (calm.matches) half.style.opacity = String(1 - this.#progress)
      else half.style.transform = pose(i ? 1 : -1, this.#progress)
    })
  }

  /** Finish ripping (1) or lay the sheet back flat (0). */
  async settle(to: 0 | 1): Promise<void> {
    const from = this.#progress
    await Promise.all(this.#halves.map((half, i) => {
      const side = i ? 1 : -1
      const frames = calm.matches
        ? [{ opacity: 1 - from }, { opacity: 1 - to }]
        : [{ transform: pose(side, from) }, { transform: pose(side, to) }]
      return half.animate(frames, {
        duration: calm.matches ? 180 : 200 + 550 * Math.abs(to - from),
        easing: to ? 'cubic-bezier(.45,.05,.6,1)' : 'cubic-bezier(.2,.8,.3,1)',
        fill: 'forwards',
      }).finished
    }))
    if (to === 0) this.#sheet.style.visibility = ''
    this.#halves.forEach((half) => half.remove())
  }
}
