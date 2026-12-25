import type { RawYear } from './summary.ts'

export class GitHubError extends Error {
  code: 'not_found' | 'rate_limited' | 'bad_token' | 'unavailable'
  constructor(code: GitHubError['code']) {
    super(code)
    this.code = code
  }
}

const QUERY = `
query ($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    name
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 100) {
        contributions { totalCount }
        repository { name url isPrivate primaryLanguage { name } }
      }
    }
  }
}`

interface Payload {
  data?: {
    user: {
      login: string
      name: string | null
      contributionsCollection: {
        totalCommitContributions: number
        totalPullRequestContributions: number
        totalIssueContributions: number
        totalPullRequestReviewContributions: number
        contributionCalendar: {
          weeks: { contributionDays: { date: string; contributionCount: number }[] }[]
        }
        commitContributionsByRepository: {
          contributions: { totalCount: number }
          repository: {
            name: string
            url: string
            isPrivate: boolean
            primaryLanguage: { name: string } | null
          }
        }[]
      }
    } | null
  } | null
  errors?: { type?: string }[]
}

export async function fetchYear(
  login: string, year: number, token: string, now = new Date(), fetcher: typeof fetch = fetch,
): Promise<RawYear> {
  const yearEnd = new Date(`${year}-12-31T23:59:59Z`)
  const to = now < yearEnd ? now : yearEnd
  let response: Response
  try {
    response = await fetcher('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        'user-agent': 'github-unwrapped',
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { login, from: `${year}-01-01T00:00:00Z`, to: to.toISOString() },
      }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new GitHubError('unavailable')
  }
  if (response.status === 401) throw new GitHubError('bad_token')
  if (response.status === 403 || response.status === 429) throw new GitHubError('rate_limited')
  if (!response.ok) throw new GitHubError('unavailable')

  const { data, errors } = (await response.json()) as Payload
  if (errors?.some((e) => e.type === 'RATE_LIMITED')) throw new GitHubError('rate_limited')
  if (errors?.some((e) => e.type === 'NOT_FOUND')) throw new GitHubError('not_found')
  if (errors?.length || !data) throw new GitHubError('unavailable')
  if (!data.user) throw new GitHubError('not_found')

  const c = data.user.contributionsCollection
  const lastDay = to.toISOString().slice(0, 10)
  return {
    login: data.user.login,
    name: data.user.name,
    year,
    // The calendar is padded to whole weeks, so trim it back to the year so far.
    days: c.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .filter((d) => d.date >= `${year}-01-01` && d.date <= lastDay)
      .map((d) => ({ date: d.date, count: d.contributionCount })),
    commits: c.totalCommitContributions,
    pullRequests: c.totalPullRequestContributions,
    issues: c.totalIssueContributions,
    reviews: c.totalPullRequestReviewContributions,
    // The token's owner can see their own private repositories. Visitors must not.
    repos: c.commitContributionsByRepository
      .filter(({ repository }) => !repository.isPrivate)
      .map(({ repository, contributions }) => ({
        name: repository.name,
        url: repository.url,
        language: repository.primaryLanguage?.name ?? null,
        commits: contributions.totalCount,
      })),
  }
}
