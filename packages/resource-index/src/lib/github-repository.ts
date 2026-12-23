import { z } from 'astro/zod'
import { parseGitHubSource, parseRepositoryUrl } from './github-source'
import type { Resource } from './resources'

const UNRECOGNIZED_LICENSE = 'NOASSERTION'

const repositorySchema = z.object({
  full_name: z.string(),
  html_url: z.url({ protocol: /^https$/, hostname: /^github\.com$/ }),
  stargazers_count: z.number(),
  language: z.string().nullable(),
  license: z.object({ spdx_id: z.string().nullable() }).nullable(),
  pushed_at: z.string(),
  archived: z.boolean(),
})

export type LicenseInfo = { kind: 'known'; id: string } | { kind: 'other' } | { kind: 'none' }

export interface Repository {
  name: string
  url: string
  stars: number
  language: string | undefined
  license: LicenseInfo
  pushedAt: string
  isArchived: boolean
}

export function repositoriesOf({ url, sources }: Pick<Resource, 'url' | 'sources'>): string[] {
  const names = [
    url === undefined ? undefined : parseRepositoryUrl(url),
    ...sources.map((source) => parseGitHubSource(source)?.repository),
  ].filter((name) => name !== undefined)
  const keys = names.map((name) => name.toLowerCase())
  return names.filter((name, index) => keys.indexOf(name.toLowerCase()) === index)
}

export function repositoryApiUrl(repository: string): string {
  return `https://api.github.com/repos/${repository}`
}

export function repositoryHeaders(token: string | undefined): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export function summarizeRepository(response: string): string {
  return JSON.stringify(repositorySchema.parse(JSON.parse(response)))
}

export function parseRepository(summary: string): Repository {
  const data = repositorySchema.parse(JSON.parse(summary))
  return {
    name: data.full_name,
    url: data.html_url,
    stars: data.stargazers_count,
    language: data.language ?? undefined,
    license: parseLicense(data.license),
    pushedAt: data.pushed_at,
    isArchived: data.archived,
  }
}

function parseLicense(license: { spdx_id: string | null } | null): LicenseInfo {
  if (!license) return { kind: 'none' }
  const id = license.spdx_id
  return id && id !== UNRECOGNIZED_LICENSE ? { kind: 'known', id } : { kind: 'other' }
}
