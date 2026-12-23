import { summarise, type Summary } from '../shared/summary.ts'

/** A made-up year, used for the landing paper and the sample parcel. */
export function sampleYear(year: number): Summary {
  let seed = 20
  const random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0
    return (seed >>> 8) / 2 ** 24
  }
  const days = []
  for (let t = Date.UTC(year, 0, 1); t <= Date.UTC(year, 11, 31); t += 864e5) {
    const date = new Date(t)
    const weekend = date.getUTCDay() % 6 === 0
    const season = 0.6 + 0.4 * Math.sin((date.getUTCMonth() / 11) * Math.PI * 2.4)
    const works = random() < (weekend ? 0.35 : 0.8) * (0.6 + season * 0.4)
    const boost = date.getUTCDay() === 2 ? 1.7 : 1
    const count = works ? Math.ceil(random() ** 2 * 16 * season * boost) : 0
    days.push({ date: date.toISOString().slice(0, 10), count })
  }
  const total = days.reduce((sum, d) => sum + d.count, 0)
  const part = (share: number) => Math.round(total * share)
  const [pullRequests, reviews, issues] = [part(0.12), part(0.09), part(0.05)]
  const repo = (name: string, language: string, share: number) =>
    ({ name, language, url: '', commits: part(share) })
  return summarise({
    login: 'sample', name: null, year, days, pullRequests, reviews, issues,
    commits: total - pullRequests - reviews - issues,
    repos: [
      repo('tiny-planner', 'TypeScript', 0.3), repo('recipe-box', 'Python', 0.18),
      repo('weather-lamp', 'Rust', 0.12), repo('dotfiles', 'Shell', 0.06), repo('portfolio', 'CSS', 0.04),
    ],
  })
}
