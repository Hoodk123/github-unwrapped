/** Turns one year of raw GitHub contributions into the facts the parcel reveals. */

export interface Day { date: string; count: number }
export interface Repo { name: string; url: string; language: string | null; commits: number }

export interface RawYear {
  login: string
  name: string | null
  year: number
  days: Day[]
  commits: number
  pullRequests: number
  issues: number
  reviews: number
  repos: Repo[]
}

export interface Streak { length: number; start: string; end: string }

export interface Character { name: string; reason: string }

export interface Summary extends Omit<RawYear, 'repos'> {
  total: number
  activeDays: number
  /** 0 to 4 for each day, relative to this person's own year. */
  levels: number[]
  busiest: Day | null
  /** Contributions by weekday, Sunday first. */
  weekdays: number[]
  /** Contributions by month, January first, ending at the latest month so far. */
  months: number[]
  streak: Streak | null
  /** Share of commits by each repository's main language, largest first. */
  languages: { name: string; share: number }[]
  repos: Repo[]
  character: Character
}

export const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i
export const FIRST_YEAR = 2008

/** In January there is little to unwrap yet, so show the year that just ended. */
export function defaultYear(now = new Date()): number {
  return now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear()
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay()
}

function levelsOf(days: Day[]): number[] {
  const active = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b)
  const at = (q: number) => active[Math.floor(q * (active.length - 1))] ?? 0
  const max = active.at(-1)
  const [q1, q2, q3] = [at(0.25), at(0.5), at(0.8)]
  return days.map(({ count }) => {
    if (count === 0) return 0
    if (count === max) return 4
    if (count <= q1) return 1
    if (count <= q2) return 2
    return count <= q3 ? 3 : 4
  })
}

function longestStreak(days: Day[]): Streak | null {
  let best: Streak | null = null
  let start = -1
  days.forEach((day, i) => {
    if (day.count === 0) { start = -1; return }
    if (start < 0) start = i
    const length = i - start + 1
    if (!best || length > best.length) best = { length, start: days[start].date, end: day.date }
  })
  return best
}

function languagesOf(repos: Repo[]): Summary['languages'] {
  const byName = new Map<string, number>()
  for (const { language, commits } of repos) {
    if (language) byName.set(language, (byName.get(language) ?? 0) + commits)
  }
  const total = [...byName.values()].reduce((a, b) => a + b, 0)
  if (total === 0) return []
  return [...byName]
    .map(([name, commits]) => ({ name, share: commits / total }))
    .sort((a, b) => b.share - a.share)
}

const percent = (share: number) => `${Math.round(share * 100)}%`

/** A title earned from the shape of the year. The first rule that fits wins. */
export function characterOf(s: Omit<Summary, 'character'>): Character {
  const weekend = (s.weekdays[0] + s.weekdays[6]) / (s.total || 1)
  const kinds = s.commits + s.pullRequests + s.reviews + s.issues || 1
  const counts = s.days.map((d) => d.count).filter(Boolean).sort((a, b) => b - a)
  const bigDays = Math.ceil(counts.length / 10)
  const inBigDays = counts.slice(0, bigDays).reduce((a, b) => a + b, 0) / (s.total || 1)
  const activity = s.activeDays / (s.days.length || 1)

  if (s.activeDays < 10) {
    return { name: 'The fresh start', reason: `${s.activeDays} active ${s.activeDays === 1 ? 'day' : 'days'}. Every big year begins with a small one.` }
  }
  if (s.streak && s.streak.length >= 30) {
    return { name: 'The marathoner', reason: `${s.streak.length} days in a row without putting the keyboard down.` }
  }
  if (weekend >= 0.4) {
    return { name: 'The weekend maker', reason: `${percent(weekend)} of the work happened on a Saturday or Sunday.` }
  }
  if (s.reviews / kinds >= 0.25) {
    return { name: 'The second pair of eyes', reason: `${s.reviews.toLocaleString('en')} reviews. Other people’s code got better too.` }
  }
  if (s.pullRequests / kinds >= 0.25) {
    return { name: 'The shipper', reason: `${s.pullRequests.toLocaleString('en')} pull requests opened. Work goes out, not just in.` }
  }
  if (inBigDays >= 0.45) {
    return { name: 'The sprinter', reason: `${bigDays} big ${bigDays === 1 ? 'day' : 'days'} did ${percent(inBigDays)} of the whole year.` }
  }
  if (activity >= 0.55) {
    return { name: 'The metronome', reason: `Active on ${percent(activity)} of days, steady all year.` }
  }
  if (s.languages.length >= 5) {
    return { name: 'The polyglot', reason: `${s.languages.length} languages in one year, and at home in all of them.` }
  }
  return { name: 'The tinkerer', reason: `${s.activeDays} active days, each with something new on the bench.` }
}

export function summarise(raw: RawYear): Summary {
  const days = [...raw.days].sort((a, b) => a.date.localeCompare(b.date))
  const weekdays = [0, 0, 0, 0, 0, 0, 0]
  const months: number[] = []
  let busiest: Day | null = null
  let total = 0
  let activeDays = 0
  for (const day of days) {
    weekdays[weekdayOf(day.date)] += day.count
    const month = Number(day.date.slice(5, 7)) - 1
    months[month] = (months[month] ?? 0) + day.count
    total += day.count
    if (day.count > 0) activeDays++
    if (day.count > (busiest?.count ?? 0)) busiest = day
  }
  const facts = {
    ...raw,
    days,
    total,
    activeDays,
    levels: levelsOf(days),
    busiest,
    weekdays,
    months,
    streak: longestStreak(days),
    languages: languagesOf(raw.repos),
    repos: [...raw.repos].sort((a, b) => b.commits - a.commits).slice(0, 5),
  }
  return { ...facts, character: characterOf(facts) }
}
