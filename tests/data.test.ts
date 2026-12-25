import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fetchYear } from '../shared/github.ts'
import { defaultYear, LOGIN, summarise, type RawYear } from '../shared/summary.ts'

const raw = (over: Partial<RawYear> = {}): RawYear => ({
  login: 'ada', name: null, year: 2026, days: [], commits: 0, pullRequests: 0,
  issues: 0, reviews: 0, repos: [], ...over,
})
const days = (start: string, counts: number[]) => counts.map((count, i) => ({
  date: new Date(Date.parse(`${start}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10), count,
}))

test('finds totals, busiest day and longest streak', () => {
  const s = summarise(raw({ days: days('2026-02-26', [1, 0, 2, 9, 1, 0, 3]) }))
  assert.equal(s.total, 16)
  assert.equal(s.activeDays, 5)
  assert.deepEqual(s.busiest, { date: '2026-03-01', count: 9 })
  assert.deepEqual(s.streak, { length: 3, start: '2026-02-28', end: '2026-03-02' })
  assert.equal(s.weekdays[0], 9) // 1 March 2026 is a Sunday
  assert.equal(s.levels[1], 0)
  assert.equal(s.levels[3], 4)
})

test('an empty year has nothing to boast about, and does not crash', () => {
  const s = summarise(raw({ days: days('2026-01-01', [0, 0, 0]) }))
  assert.equal(s.total, 0)
  assert.equal(s.busiest, null)
  assert.equal(s.streak, null)
  assert.deepEqual(s.languages, [])
})

test('the busiest day always prints largest', () => {
  assert.deepEqual(summarise(raw({ days: days('2026-01-01', [0, 1, 0]) })).levels, [0, 4, 0])
})

test('adds up months, stopping at the latest one', () => {
  const s = summarise(raw({ days: days('2026-01-30', [1, 2, 3, 4]) }))
  assert.deepEqual(s.months, [3, 7])
})

test('gives each kind of year its own character', () => {
  const name = (counts: number[], over: Partial<RawYear> = {}) =>
    summarise(raw({ days: days('2026-01-01', counts), commits: 100, ...over })).character.name
  const each = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i))
  // 1 January 2026 is a Thursday, so i % 7 of 2 and 3 are the weekend.
  assert.equal(name([1, 0, 0]), 'The fresh start')
  assert.equal(name(each(40, () => 2)), 'The marathoner')
  assert.equal(name(each(70, (i) => (i % 7 === 2 || i % 7 === 3 ? 5 : 0))), 'The weekend maker')
  const steady = each(70, (i) => (i % 7 === 2 ? 0 : 2))
  assert.equal(name(steady), 'The metronome')
  assert.equal(name(steady, { reviews: 60 }), 'The second pair of eyes')
  assert.equal(name(steady, { pullRequests: 60 }), 'The shipper')
  assert.equal(name(each(70, (i) => (i % 2) * 2)), 'The tinkerer')
  assert.equal(name(each(100, (i) => (i === 4 ? 90 : i % 3 === 0 ? 1 : 0))), 'The sprinter')
})

test('weighs languages by commits', () => {
  const repo = (name: string, language: string | null, commits: number) =>
    ({ name, url: '', language, commits })
  const s = summarise(raw({ repos: [repo('a', 'Go', 1), repo('b', 'CSS', 2), repo('c', 'Go', 5), repo('d', null, 9)] }))
  assert.deepEqual(s.languages, [{ name: 'Go', share: 0.75 }, { name: 'CSS', share: 0.25 }])
  assert.deepEqual(s.repos.map((r) => r.name), ['d', 'c', 'b', 'a'])
})

test('January looks back at the previous year', () => {
  assert.equal(defaultYear(new Date('2027-01-31T23:00:00Z')), 2026)
  assert.equal(defaultYear(new Date('2026-12-23T00:00:00Z')), 2026)
})

test('accepts only real GitHub usernames', () => {
  for (const ok of ['a', 'Hoodk123', 'a-b-c']) assert.ok(LOGIN.test(ok), ok)
  for (const bad of ['', '-a', 'a-', 'a--b', 'a/b', 'a'.repeat(40)]) assert.ok(!LOGIN.test(bad), bad)
})

const payload = (user: unknown, errors?: unknown) =>
  (async () => Response.json({ data: { user }, errors })) as typeof fetch
const user = {
  login: 'Ada', name: 'Ada',
  contributionsCollection: {
    totalCommitContributions: 4, totalPullRequestContributions: 3,
    totalIssueContributions: 2, totalPullRequestReviewContributions: 1,
    contributionCalendar: { weeks: [{ contributionDays: [
      { date: '2025-12-31', contributionCount: 7 }, { date: '2026-01-01', contributionCount: 1 },
      { date: '2026-01-02', contributionCount: 2 }, { date: '2026-01-03', contributionCount: 0 },
    ] }] },
    commitContributionsByRepository: [
      { contributions: { totalCount: 3 }, repository: { name: 'secret', url: 'x', isPrivate: true, primaryLanguage: null } },
      { contributions: { totalCount: 1 }, repository: { name: 'open', url: 'y', isPrivate: false, primaryLanguage: { name: 'Go' } } },
    ],
  },
}

test('never exposes private repositories, and trims days outside the year so far', async () => {
  const year = await fetchYear('ada', 2026, 't', new Date('2026-01-02T12:00:00Z'), payload(user))
  assert.deepEqual(year.repos.map((r) => r.name), ['open'])
  assert.deepEqual(year.days.map((d) => d.date), ['2026-01-01', '2026-01-02'])
})

test('maps GitHub failures to codes', async () => {
  const now = new Date()
  const reply = (status: number) => (async () => new Response('{}', { status })) as typeof fetch
  await assert.rejects(fetchYear('x', 2026, 't', now, payload(null, [{ type: 'NOT_FOUND' }])), { code: 'not_found' })
  await assert.rejects(fetchYear('x', 2026, 't', now, reply(401)), { code: 'bad_token' })
  await assert.rejects(fetchYear('x', 2026, 't', now, reply(403)), { code: 'rate_limited' })
  await assert.rejects(fetchYear('x', 2026, 't', now, reply(502)), { code: 'unavailable' })
})
