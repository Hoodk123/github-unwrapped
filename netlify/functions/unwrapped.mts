import type { Config, Context } from '@netlify/functions'
import { fetchYear, GitHubError } from '../../shared/github.ts'
import { FIRST_YEAR, LOGIN, summarise } from '../../shared/summary.ts'

const STATUS = { not_found: 404, rate_limited: 503, bad_token: 500, unavailable: 502 } as const

const fail = (code: string, status: number) =>
  Response.json({ error: code }, { status, headers: { 'cache-control': 'no-store' } })

export default async (_req: Request, context: Context) => {
  const { login = '', year: yearText = '' } = context.params
  const year = Number(yearText)
  if (!LOGIN.test(login)) return fail('not_found', 404)
  if (!/^\d{4}$/.test(yearText) || year < FIRST_YEAR || year > new Date().getUTCFullYear()) {
    return fail('bad_year', 400)
  }

  const token = Netlify.env.get('GITHUB_TOKEN')?.trim()
  if (!token) return fail('no_token', 500)

  try {
    const summary = summarise(await fetchYear(login, year, token))
    return Response.json(summary, {
      headers: {
        'cache-control': 'public, max-age=0, must-revalidate',
        'netlify-cdn-cache-control': 'public, durable, s-maxage=3600',
      },
    })
  } catch (error) {
    const code = error instanceof GitHubError ? error.code : 'unavailable'
    console.error('Could not build summary:', code)
    return fail(code, STATUS[code])
  }
}

export const config: Config = {
  path: '/api/unwrapped/:year/:login',
  method: 'GET',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
