import '@fontsource/bagel-fat-one/latin.css'
import '@fontsource-variable/onest/wght.css'
import './style.css'
import { defaultYear, FIRST_YEAR, LOGIN, type Summary } from '../shared/summary.ts'
import { poster } from './paper.ts'
import { sampleYear } from './sample.ts'
import { landing, parcel, type Sheet } from './sheets.ts'
import { Tear } from './tear.ts'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const stage = $('stage')
const controls = $('controls')
const back = $<HTMLButtonElement>('back')
const tearButton = $<HTMLButtonElement>('tear')
const left = $('left')

const sample = sampleYear(defaultYear())
let current: Summary | null = null
let sheets: Sheet[] = []
let index = 0
let busy = false
let request = 0

const ERRORS: Record<string, string> = {
  not_found: 'GitHub has no user with that name. Check the spelling.',
  rate_limited: 'GitHub is limiting requests right now. Try again in a few minutes.',
  no_token: 'This site has no GitHub token set up yet, so only the sample parcel works.',
  bad_token: 'This site’s GitHub token has expired or is wrong, so only the sample parcel works.',
  bad_year: 'That year can’t be wrapped. Try this one.',
  unavailable: 'GitHub didn’t answer. Check your connection and try again.',
}

function build(sheet: Sheet): HTMLElement {
  const el = document.createElement('section')
  el.className = `sheet ${sheet.id}`
  if (sheet.ground) el.style.background = sheet.ground
  el.innerHTML = sheet.html
  return el
}

const top = () => stage.querySelector<HTMLElement>(':scope > .sheet:last-of-type')!

function refresh(focus = true) {
  const remaining = sheets.length - 1 - index
  controls.hidden = sheets.length < 2
  back.hidden = index === 0
  tearButton.hidden = remaining === 0
  tearButton.textContent = index === 0 ? 'Tear it open' : 'Tear a layer'
  left.textContent = remaining === 0 ? 'All unwrapped' : `${remaining} ${remaining === 1 ? 'layer' : 'layers'} left`
  if (focus) top().querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
}

function show(next: Sheet[], focus = true) {
  sheets = next
  index = 0
  busy = false
  stage.replaceChildren(build(sheets[0]))
  refresh(focus)
}

function goLanding(error = '', login = '', focus = true) {
  request++
  current = null
  document.title = 'GitHub Unwrapped'
  show([landing(sample, error, login)], false)
  if (error) $('login').focus()
  else if (focus) top().querySelector<HTMLElement>('h1')?.focus()
}

/** Put the next sheet underneath and split the top one. */
function startTear(): Tear {
  const above = top()
  const below = build(sheets[index + 1])
  below.inert = true
  above.before(below)
  return new Tear(above)
}

async function finishTear(tear: Tear, to: 0 | 1) {
  busy = true
  const [below, above] = stage.querySelectorAll<HTMLElement>(':scope > .sheet')
  await tear.settle(to)
  if (!above?.isConnected) return // The parcel was swapped mid-tear.
  busy = false
  if (to === 1) {
    above.remove()
    below.inert = false
    index++
    refresh()
  } else {
    below.remove()
  }
}

function next() {
  if (!busy && index < sheets.length - 1) void finishTear(startTear(), 1)
}

async function previous() {
  if (busy || index === 0) return
  busy = true
  const under = top()
  under.inert = true
  const above = build(sheets[index - 1])
  under.after(above)
  const tear = new Tear(above)
  tear.progress = 1
  await tear.settle(0)
  if (!under.isConnected) return
  under.remove()
  index--
  busy = false
  refresh()
}

// Swiping either way pulls the paper apart under the finger.
let drag: { x: number; y: number; id: number; tear: Tear | null; travel: number } | null = null
stage.addEventListener('pointerdown', (e) => {
  if (busy || drag || e.button !== 0 || index >= sheets.length - 1) return
  if ((e.target as Element).closest('a, button, input')) return
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, tear: null, travel: 0 }
})
stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return
  const dx = Math.abs(e.clientX - drag.x)
  if (!drag.tear) {
    if (dx < 10 || dx < Math.abs(e.clientY - drag.y)) return
    if (busy) { drag = null; return }
    busy = true
    drag.tear = startTear()
    stage.setPointerCapture(e.pointerId)
  }
  drag.travel = (dx - 10) / Math.min(innerWidth, 700)
  drag.tear.progress = drag.travel
})
const release = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return
  const { tear, travel } = drag
  drag = null
  if (tear) void finishTear(tear, e.type === 'pointerup' && travel > 0.18 ? 1 : 0)
}
stage.addEventListener('pointerup', release)
stage.addEventListener('pointercancel', release)

tearButton.addEventListener('click', next)
back.addEventListener('click', previous)
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.('input')) return
  if (e.key === 'ArrowRight') next()
  if (e.key === 'ArrowLeft') void previous()
})

async function load(login: string, year: number) {
  const mine = ++request
  const button = stage.querySelector<HTMLButtonElement>('form button')
  if (button) {
    button.disabled = true
    button.textContent = 'Printing the paper…'
  }
  let error = 'unavailable'
  try {
    const response = await fetch(`/api/unwrapped/${year}/${encodeURIComponent(login)}`)
    const body = await response.json()
    if (mine !== request) return
    if (response.ok) {
      current = body as Summary
      document.title = `@${current.login}’s ${year}, unwrapped`
      show(parcel(current, false))
      return
    }
    error = response.status === 429 ? 'rate_limited' : body.error
  } catch { /* Offline, or not JSON: keep the default message. */ }
  if (mine === request) goLanding(ERRORS[error] ?? ERRORS.unavailable, login)
}

function openSample() {
  request++
  current = sample
  document.title = 'A sample year, unwrapped'
  show(parcel(sample, true))
}

function route(focus = true) {
  const params = new URLSearchParams(location.search)
  const login = params.get('u') ?? ''
  const year = Number(params.get('y')) || defaultYear()
  if (params.has('sample')) return openSample()
  goLanding('', login, focus)
  if (!login) return
  if (!LOGIN.test(login)) return goLanding(ERRORS.not_found, login)
  if (year < FIRST_YEAR || year > new Date().getUTCFullYear()) return goLanding(ERRORS.bad_year, login)
  void load(login, year)
}
addEventListener('popstate', () => route())

stage.addEventListener('submit', (e) => {
  e.preventDefault()
  const login = $<HTMLInputElement>('login').value.trim().replace(/^@/, '')
  if (!LOGIN.test(login)) return goLanding(ERRORS.not_found, login)
  const year = defaultYear()
  history.pushState(null, '', `?u=${login}&y=${year}`)
  void load(login, year)
})

const ACTIONS: Record<string, () => void | Promise<void>> = {
  sample() {
    history.pushState(null, '', '?sample')
    openSample()
  },
  restart() {
    history.pushState(null, '', location.pathname)
    goLanding()
  },
  async save() {
    if (!current) return
    const status = $('status')
    try {
      const url = URL.createObjectURL(await poster(current, current === sample))
      const a = Object.assign(document.createElement('a'), {
        href: url, download: `${current.login}-${current.year}-unwrapped.png`,
      })
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      status.textContent = 'Image saved.'
    } catch {
      status.textContent = 'The image couldn’t be made. Take a screenshot instead.'
    }
  },
  async link() {
    const status = $('status')
    try {
      await navigator.clipboard.writeText(location.href)
      status.textContent = 'Link copied.'
    } catch {
      status.textContent = 'Copying is blocked here. Copy the address from your browser instead.'
    }
  },
}
stage.addEventListener('click', (e) => {
  const action = (e.target as Element).closest<HTMLElement>('[data-action]')?.dataset.action
  if (action) void ACTIONS[action]?.()
})

route(false)
