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

export interface Summary extends Omit<RawYear, 'repos'> {
  total: number
  activeDays: number
  /** 0 to 4 for each day, relative to this person's own year. */
  levels: number[]
  busiest: Day | null
  /** Contributions by weekday, Sunday first. */
  weekdays: number[]
  streak: Streak | null
  /** Share of commits by each repository's main language, largest first. */
  languages: { name: string; share: number }[]
  repos: Repo[]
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

export function summarise(raw: RawYear): Summary {
  const days = [...raw.days].sort((a, b) => a.date.localeCompare(b.date))
  const weekdays = [0, 0, 0, 0, 0, 0, 0]
  let busiest: Day | null = null
  let total = 0
  let activeDays = 0
  for (const day of days) {
    weekdays[weekdayOf(day.date)] += day.count
    total += day.count
    if (day.count > 0) activeDays++
    if (day.count > (busiest?.count ?? 0)) busiest = day
  }
  return {
    ...raw,
    days,
    total,
    activeDays,
    levels: levelsOf(days),
    busiest,
    weekdays,
    streak: longestStreak(days),
    languages: languagesOf(raw.repos),
    repos: [...raw.repos].sort((a, b) => b.commits - a.commits).slice(0, 5),
  }
}
