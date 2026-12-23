const RAW_HOST = 'raw.githubusercontent.com'

export interface GitHubSource {
  label: string
  rawUrl: string
  rawRoot: string
  blobUrl: string
  blobRoot: string
}

export function parseGitHubSource(source: string): GitHubSource | undefined {
  if (!URL.canParse(source)) return undefined

  const url = new URL(source)
  if (url.protocol !== 'https:' || url.hostname !== RAW_HOST) return undefined

  const [owner, repo, ...rest] = url.pathname.slice(1).split('/')
  const hasQualifiedRef = rest[0] === 'refs' && (rest[1] === 'heads' || rest[1] === 'tags')
  const refLength = hasQualifiedRef ? 3 : 1
  const ref = rest.slice(0, refLength).join('/')
  const path = rest.slice(refLength).join('/')
  if (!owner || !repo || !ref || !path) return undefined

  const repository = `${owner}/${repo}`
  const rawRoot = `https://${RAW_HOST}/${repository}/${ref}/`
  const blobRoot = `https://github.com/${repository}/blob/${ref}/`
  return {
    label: `${repository}/${path}`,
    rawUrl: rawRoot + path,
    rawRoot,
    blobUrl: blobRoot + path,
    blobRoot,
  }
}

export function requireGitHubSource(source: string): GitHubSource {
  const parsed = parseGitHubSource(source)
  if (!parsed) throw new Error(`Unsupported markdown source: ${source}`)
  return parsed
}
