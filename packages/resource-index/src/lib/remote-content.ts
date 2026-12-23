import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const FETCH_TIMEOUT_MS = 10_000
const RETRY_DELAYS_MS = [500, 1_500]

export const PUBLISHED_DIRECTORY = 'sources'

export interface Snapshot {
  source: string
  fetchedAt: string
  content: string
}

interface RemoteContentOptions {
  id: string
  source: string
  siteUrl: string | undefined
  backupDirectory: string
  headers?: Record<string, string>
  transform?: (content: string) => string
  retryDelaysMs?: readonly number[]
}

class HttpError extends Error {
  constructor(
    url: string,
    readonly status: number,
  ) {
    super(`${url} responded with HTTP ${status}`)
  }

  get isRetryable(): boolean {
    return this.status === 429 || this.status >= 500
  }
}

export async function loadRemoteContent({
  id,
  source,
  siteUrl,
  backupDirectory,
  headers = {},
  transform = (content) => content,
  retryDelaysMs = RETRY_DELAYS_MS,
}: RemoteContentOptions): Promise<Snapshot> {
  try {
    const content = transform(await fetchWithRetry(source, headers, retryDelaysMs))
    return { source, fetchedAt: new Date().toISOString(), content }
  } catch (error) {
    const backup =
      (await readLocalBackup(id, source, backupDirectory)) ??
      (await fetchPublishedBackup(id, source, siteUrl))
    if (!backup) {
      throw new Error(`Cannot load ${source} for "${id}" and no earlier copy exists`, {
        cause: error,
      })
    }
    console.warn(
      `[sources] ${id}: using the copy of ${source} from ${backup.fetchedAt} (${describe(error)})`,
    )
    return backup
  }
}

async function fetchWithRetry(
  url: string,
  headers: Record<string, string>,
  delaysMs: readonly number[],
): Promise<string> {
  for (const delayMs of delaysMs) {
    try {
      return await fetchText(url, headers)
    } catch (error) {
      if (error instanceof HttpError && !error.isRetryable) throw error
      await sleep(delayMs)
    }
  }
  return fetchText(url, headers)
}

async function fetchText(url: string, headers: Record<string, string> = {}): Promise<string> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  if (!response.ok) throw new HttpError(url, response.status)
  return response.text()
}

async function readLocalBackup(id: string, source: string, directory: string) {
  try {
    return findSnapshot(await readFile(join(directory, `${id}.json`), 'utf8'), source)
  } catch {
    return undefined
  }
}

async function fetchPublishedBackup(id: string, source: string, siteUrl: string | undefined) {
  if (siteUrl === undefined) return undefined
  try {
    const url = new URL(`/${PUBLISHED_DIRECTORY}/${id}.json`, siteUrl)
    return findSnapshot(await fetchText(url.href), source)
  } catch {
    return undefined
  }
}

function findSnapshot(json: string, source: string): Snapshot | undefined {
  const snapshots: unknown = JSON.parse(json)
  if (!Array.isArray(snapshots)) return undefined
  return snapshots.filter(isSnapshot).find((snapshot) => snapshot.source === source)
}

function isSnapshot(value: unknown): value is Snapshot {
  if (typeof value !== 'object' || value === null) return false
  const { source, fetchedAt, content } = value as Partial<Record<keyof Snapshot, unknown>>
  return [source, fetchedAt, content].every((field) => typeof field === 'string')
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
