import type { Summary } from '../shared/summary.ts'
import { motif, paper, printFor, weeksFor } from './paper.ts'

export interface Sheet { id: string; html: string; ground?: string }

const esc = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const num = (n: number) => n.toLocaleString('en')
const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' })

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const wrap = (s: Summary) =>
  `<div class="wrap">${paper(s, weeksFor(innerWidth, innerHeight), 'slice')}</div>`

export function landing(sample: Summary, error = '', login = ''): Sheet {
  return {
    id: 'landing',
    ground: printFor(sample.login).ground,
    html: `${wrap(sample)}
      <div class="tag">
        <h1 tabindex="-1">GitHub Unwrapped</h1>
        <p>Your ${sample.year} on GitHub, wrapped in paper printed from your own contributions.</p>
        <form>
          <label for="login">GitHub username</label>
          <input id="login" name="login" value="${esc(login)}" required maxlength="39" autocomplete="username"
            autocapitalize="none" autocorrect="off" spellcheck="false" ${error ? 'aria-invalid="true"' : ''} aria-describedby="error" />
          <p id="error" role="alert">${esc(error)}</p>
          <button type="submit">Wrap my year</button>
        </form>
        <button type="button" class="plain" data-action="sample">Open a sample parcel</button>
      </div>`,
  }
}

function cover(s: Summary, isSample: boolean): Sheet {
  return {
    id: 'cover',
    ground: printFor(s.login).ground,
    html: `${wrap(s)}
      <div class="tag">
        <h2 tabindex="-1">${isSample ? 'A sample year' : `@${esc(s.login)}`}</h2>
        <p>${isSample ? `A made-up ${s.year}, so you can see what’s inside.` : `Everything from ${s.year}. Each shape on this paper is one day.`}</p>
        <p>Swipe to tear the paper, or use the button below.</p>
      </div>`,
  }
}

function total(s: Summary): Sheet {
  const digits = num(s.total)
  const kinds: [number, string, string][] = [
    [s.commits, 'commit', 'commits'],
    [s.pullRequests, 'pull request', 'pull requests'],
    [s.reviews, 'review', 'reviews'],
    [s.issues, 'issue', 'issues'],
  ]
  return {
    id: 'total',
    html: `<h2 tabindex="-1"><span class="huge" style="--len:${digits.length}">${digits}</span> ${s.total === 1 ? 'contribution' : 'contributions'}</h2>
      <p>Spread over ${plural(s.activeDays, 'day')} of ${s.year}.</p>
      <ul class="kinds">${kinds.filter(([n]) => n > 0).map(([n, one, many]) => `<li>${plural(n, one, many)}</li>`).join('')}</ul>`,
  }
}

function busiest(s: Summary): Sheet | null {
  if (!s.busiest) return null
  const print = { ground: '#ffd94a', ink: '#f0442b', second: '#f0442b', motif: printFor(s.login).motif }
  return {
    id: 'busiest',
    html: `<svg class="bloom" viewBox="0 0 1 1" aria-hidden="true">${motif(print, 4, 0.5, 0.5)}</svg>
      <h2 tabindex="-1">${day(s.busiest.date)} was the big one</h2>
      <p>${plural(s.busiest.count, 'contribution')} in a single day.</p>`,
  }
}

function weekdays(s: Summary): Sheet | null {
  if (s.activeDays < 7) return null // Too few days to call it a habit.
  const max = Math.max(...s.weekdays)
  const top = s.weekdays.indexOf(max)
  const share = Math.round((max / s.total) * 100)
  const ribbons = s.weekdays.map((n, i) =>
    `<li class="${i === top ? 'top' : ''}" style="--h:${(n / max).toFixed(3)}"><span class="ribbon"></span><span class="count">${num(n)}</span><abbr title="${DAYS[i]}">${DAYS[i].slice(0, 3)}</abbr></li>`)
  return {
    id: 'weekdays',
    html: `<ol class="ribbons" aria-label="Contributions by weekday">${ribbons.join('')}</ol>
      <h2 tabindex="-1">${DAYS[top]}s did the heavy lifting</h2>
      <p>${share}% of the year’s contributions landed on a ${DAYS[top]}.</p>`,
  }
}

/** A paper chain with one link per day. Each link passes over the next, then under it. */
function chain(links: number): string {
  const across = Math.max(3, Math.ceil(Math.sqrt(links * 1.3)))
  const cols = Math.min(across, links)
  const rows = Math.ceil(links / cols)
  const step = 0.6
  const colours = ['#ffd94a', '#ffb3d1', '#f0442b']
  const parts: string[] = []
  for (let i = 0; i < links; i++) {
    const x = 0.5 + (i % cols) * step
    const y = 0.5 + Math.floor(i / cols) * 1.08
    const colour = (n: number) => colours[n % colours.length]
    parts.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".4" stroke="${colour(i)}"/>`)
    if (i % cols > 0) {
      const px = x - step
      // Redraw the upper right of the previous link so the two interlock.
      parts.push(`<path d="M${(px + 0.1).toFixed(3)} ${(y - 0.387).toFixed(3)}A.4 .4 0 0 1 ${(px + 0.4).toFixed(3)} ${y.toFixed(3)}" stroke="${colour(i - 1)}"/>`)
    }
  }
  const width = 1 + (cols - 1) * step
  return `<svg class="chain" viewBox="0 0 ${width.toFixed(2)} ${(rows * 1.08).toFixed(2)}" fill="none" stroke-width=".15" aria-hidden="true">${parts.join('')}</svg>`
}

function streak(s: Summary): Sheet | null {
  if (!s.streak || s.streak.length < 2) return null
  return {
    id: 'streak',
    html: `${chain(s.streak.length)}
      <h2 tabindex="-1">${s.streak.length} days in a row</h2>
      <p>The longest streak ran from ${day(s.streak.start)} to ${day(s.streak.end)}. One link for each day.</p>`,
  }
}

function languages(s: Summary): Sheet | null {
  if (!s.languages.length) return null
  const shown = s.languages.slice(0, 5)
  const rest = s.languages.slice(5).reduce((sum, l) => sum + l.share, 0)
  if (rest > 0) shown.push({ name: 'Everything else', share: rest })
  const percent = (share: number) => (share < 0.01 ? 'under 1%' : `${Math.round(share * 100)}%`)
  return {
    id: 'languages',
    html: `<ol class="bands" aria-label="Commits by language">${shown.map((l) =>
      `<li style="--share:${l.share.toFixed(4)}"><span>${esc(l.name)}</span><span>${percent(l.share)}</span></li>`).join('')}</ol>
      <h2 tabindex="-1">Mostly ${esc(s.languages[0].name)}</h2>
      <p>Commits to public repositories, grouped by each one’s main language.</p>`,
  }
}

function repos(s: Summary): Sheet | null {
  if (!s.repos.length) return null
  return {
    id: 'repos',
    html: `<h2 tabindex="-1">Where the commits went</h2>
      <ol class="tags">${s.repos.map((r) => {
        const name = r.url.startsWith('https://github.com/')
          ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a>` : esc(r.name)
        return `<li><strong>${name}</strong><span>${plural(r.commits, 'commit')}</span></li>`
      }).join('')}</ol>`,
  }
}

function keep(s: Summary, isSample: boolean): Sheet {
  const print = printFor(s.login)
  const key = [[0, 'Quiet day'], [1, 'A little'], [2, 'Steady'], [3, 'Busy'], [4, 'Busiest']] as const
  return {
    id: 'keep',
    html: `<div class="roll" style="background:${print.ground}">${paper(s, 2, 'meet')}</div>
      <div class="keep">
        <h2 tabindex="-1">Keep the paper</h2>
        <p>${s.days.length} days, printed two weeks to a row from January 1.</p>
        <ul class="key" style="background:${print.ground}">${key.map(([level, label]) =>
          `<li><svg viewBox="0 0 1 1" aria-hidden="true">${motif(print, level, 0.5, 0.5)}</svg><span>${label}</span></li>`).join('')}</ul>
        <div class="actions">
          <button type="button" data-action="save">Save as image</button>
          ${isSample ? '' : '<button type="button" class="plain" data-action="link">Copy link</button>'}
          <button type="button" class="plain" data-action="restart">${isSample ? 'Wrap my year' : 'Wrap another year'}</button>
        </div>
        <p id="status" role="status"></p>
      </div>`,
  }
}

function empty(s: Summary): Sheet {
  return {
    id: 'empty',
    html: `<h2 tabindex="-1">Nothing inside yet</h2>
      <p>@${esc(s.login)} has no public contributions in ${s.year}. Private work only shows up if it’s switched on in GitHub’s profile settings.</p>
      <div class="actions"><button type="button" data-action="restart">Try another username</button></div>`,
  }
}

export function parcel(s: Summary, isSample: boolean): Sheet[] {
  if (s.total === 0) return [cover(s, isSample), empty(s)]
  return [cover(s, isSample), total(s), busiest(s), weekdays(s), streak(s), languages(s), repos(s), keep(s, isSample)]
    .filter((sheet) => sheet !== null)
}
