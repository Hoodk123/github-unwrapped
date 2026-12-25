import type { Summary } from '../shared/summary.ts'
import { CARDS } from './cards.ts'
import { indexOfMax, monthDay, MONTHS, num, plural, WEEKDAYS } from './dates.ts'
import { INKS, motif, paper, printFor, rosette, weeksFor } from './paper.ts'

export interface Sheet { id: string; html: string; ground?: string }

const esc = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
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
        <p>Swipe to tear the paper, or use the button below. There’s music too.</p>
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
    html: `<canvas class="pile" aria-hidden="true"></canvas>
      <h2 tabindex="-1"><span class="huge" style="--len:${digits.length}" aria-hidden="true">${digits}</span><span class="unseen">${digits}</span> ${s.total === 1 ? 'contribution' : 'contributions'}</h2>
      <p>${s.activeDays === 1 ? '1 active day, 1 shape. Tap it.' : `${num(s.activeDays)} active days, one shape each. Tap them.`}</p>
      <ul class="kinds">${kinds.filter(([n]) => n > 0).map(([n, one, many]) => `<li>${plural(n, one, many)}</li>`).join('')}</ul>`,
  }
}

function busiest(s: Summary): Sheet | null {
  if (!s.busiest) return null
  const print = { ...printFor(s.login), ground: '#ffd94a', second: '#f0442b' }
  return {
    id: 'busiest',
    html: `<button type="button" class="bloom" aria-label="Let the day burst"><svg viewBox="0 0 1 1" aria-hidden="true">${motif(print, 4, 0.5, 0.5)}</svg></button>
      <h2 tabindex="-1">${monthDay(s.busiest.date)} was the big one</h2>
      <p>${plural(s.busiest.count, 'contribution')} in a single day. Tap the shape to let them out.</p>`,
  }
}

/** Twelve shapes, each with an area that matches its month. */
function months(s: Summary): Sheet | null {
  if (s.months.length < 2) return null
  const max = Math.max(...s.months)
  const top = indexOfMax(s.months)
  const print = { ...printFor(s.login), ground: '#ffb27a', ink: '#2336c9', second: '#f0442b' }
  return {
    id: 'months',
    html: `<div class="garden" role="group" aria-label="Contributions by month">${s.months.map((n, i) =>
      `<button type="button" data-pick="${i}" aria-pressed="${i === top}" style="--i:${i};--size:${Math.sqrt(n / max).toFixed(3)}">
        <svg viewBox="0 0 1 1" aria-hidden="true">${motif(print, i === top ? 4 : 3, 0.5, 0.5)}</svg><span>${MONTHS[i].slice(0, 3)}</span><span class="unseen">${plural(n, 'contribution')}</span></button>`).join('')}</div>
      <h2 tabindex="-1">${MONTHS[top]} was in full bloom</h2>
      <p class="detail" aria-live="polite">${pickMonth(s, top)}</p>`,
  }
}

export const pickMonth = (s: Summary, i: number) =>
  `${MONTHS[i]}: ${plural(s.months[i], 'contribution')}, ${Math.round((s.months[i] / s.total) * 100)}% of the year.`
export const pickWeekday = (s: Summary, i: number) =>
  `${WEEKDAYS[i]}s: ${plural(s.weekdays[i], 'contribution')}, ${Math.round((s.weekdays[i] / s.total) * 100)}% of the year.`

function weekdays(s: Summary): Sheet | null {
  if (s.activeDays < 7) return null // Too few days to call it a habit.
  const max = Math.max(...s.weekdays)
  const top = indexOfMax(s.weekdays)
  return {
    id: 'weekdays',
    html: `<div class="ribbons" role="group" aria-label="Contributions by weekday">${s.weekdays.map((n, i) =>
      `<button type="button" data-pick="${i}" aria-pressed="${i === top}" style="--i:${i};--h:${(n / max).toFixed(3)}"><span class="ribbon"></span><span class="count">${num(n)}</span><span class="day" aria-hidden="true">${WEEKDAYS[i].slice(0, 3)}</span><span class="unseen">on ${WEEKDAYS[i]}s</span></button>`).join('')}</div>
      <h2 tabindex="-1">${WEEKDAYS[top]}s did the heavy lifting</h2>
      <p class="detail" aria-live="polite">${pickWeekday(s, top)}</p>`,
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
    parts.push(`<g class="link" style="--i:${(i * Math.min(1, 24 / links)).toFixed(2)}"><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".4" stroke="${colour(i)}"/></g>`)
    if (i % cols > 0) {
      const px = x - step
      // Redraw the upper right of the previous link so the two interlock.
      parts.push(`<path class="link" style="--i:${(i * Math.min(1, 24 / links)).toFixed(2)}" d="M${(px + 0.1).toFixed(3)} ${(y - 0.387).toFixed(3)}A.4 .4 0 0 1 ${(px + 0.4).toFixed(3)} ${y.toFixed(3)}" stroke="${colour(i - 1)}"/>`)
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
      <p>The longest streak ran from ${monthDay(s.streak.start)} to ${monthDay(s.streak.end)}. One link for each day.</p>`,
  }
}

function languages(s: Summary): Sheet | null {
  if (!s.languages.length) return null
  const shown = s.languages.slice(0, 5)
  const rest = s.languages.slice(5).reduce((sum, l) => sum + l.share, 0)
  if (rest > 0) shown.push({ name: 'Everything else', share: rest })
  const percent = (share: number) => (share < 0.01 ? 'under 1%' : `${Math.round(share * 100)}%`)
  const quiz = s.languages.length >= 3
  const options = s.languages.slice(0, 3).map((l) => l.name).sort()
  return {
    id: quiz ? 'languages asking' : 'languages',
    html: `<ol class="bands" aria-label="Commits by language">${shown.map((l, i) =>
      `<li style="--i:${i};--share:${l.share.toFixed(4)}"><span>${esc(l.name)}</span><span>${percent(l.share)}</span></li>`).join('')}</ol>
      ${quiz ? `<div class="question"><h2 tabindex="-1">Which language got the most commits?</h2>
        <div class="options">${options.map((name) => `<button type="button" data-guess="${esc(name)}">${esc(name)}</button>`).join('')}</div></div>` : ''}
      <div class="answer"><h2 tabindex="-1">Mostly ${esc(s.languages[0].name)}</h2>
      <p>Commits to public repositories, grouped by each one’s main language.</p></div>`,
  }
}

function repos(s: Summary): Sheet | null {
  if (!s.repos.length) return null
  return {
    id: 'repos',
    html: `<h2 tabindex="-1">Where the commits went</h2>
      <ol class="tags">${s.repos.map((r, i) => {
        const name = r.url.startsWith('https://github.com/')
          ? `<a href="${esc(r.url)}" target="_blank" rel="noopener" draggable="false">${esc(r.name)}</a>` : esc(r.name)
        return `<li style="--i:${i}"><strong>${name}</strong><span>${plural(r.commits, 'commit')}</span></li>`
      }).join('')}</ol>`,
  }
}

/** The whole paper, with a slider to look up any day. */
function explore(s: Summary): Sheet {
  const print = printFor(s.login)
  const start = Math.max(0, s.days.findIndex((d) => d.date === s.busiest?.date))
  return {
    id: 'explore',
    html: `<div class="roll" style="background:${print.ground};--spot:${print.text}">${paper(s, 2, 'meet')}</div>
      <div class="lookup">
        <h2 tabindex="-1">Every day of ${s.year}</h2>
        <p>Slide through the year, or tap a shape. Each row is two weeks.</p>
        <p class="found"></p>
        <input type="range" min="0" max="${s.days.length - 1}" value="${start}" aria-label="Day of the year" />
      </div>`,
  }
}

function character(s: Summary): Sheet {
  return {
    id: 'character',
    html: `<div class="prize">${rosette({ ...printFor(s.login), ink: '#f0442b', second: '#2336c9' })}</div>
      <h2 tabindex="-1">${esc(s.character.name)}</h2>
      <p>${esc(s.character.reason)}</p>`,
  }
}

function cards(s: Summary, isSample: boolean): Sheet {
  const ink = INKS.findIndex((i) => i.ground === printFor(s.login).ground)
  return {
    id: 'cards',
    html: `<div class="preview"><img alt="" width="1080" height="1920" draggable="false" /></div>
      <form class="maker">
        <h2 tabindex="-1">Take it with you</h2>
        <fieldset><legend>Card</legend><div class="choices">${Object.entries(CARDS).map(([id, label], i) =>
          `<label><input type="radio" name="card" value="${id}" ${i === 0 ? 'checked' : ''} /><span>${label}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Paper colour</legend><div class="swatches">${INKS.map((inks, i) =>
          `<label style="--ground:${inks.ground};--ink:${inks.ink}"><input type="radio" name="ink" value="${i}" ${i === ink ? 'checked' : ''} /><span class="unseen">${inks.name}</span></label>`).join('')}</div></fieldset>
        <div class="actions">
          <button type="button" data-action="share" hidden>Share</button>
          <button type="button" data-action="save">Save image</button>
          ${isSample ? '' : '<button type="button" class="plain" data-action="link">Copy link</button>'}
          <button type="button" class="plain" data-action="restart">${isSample ? 'Wrap my year' : 'Wrap another year'}</button>
        </div>
        <p id="status" role="status"></p>
      </form>`,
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
  return [
    cover(s, isSample), total(s), busiest(s), months(s), weekdays(s), streak(s),
    languages(s), repos(s), explore(s), character(s), cards(s, isSample),
  ].filter((sheet) => sheet !== null)
}
