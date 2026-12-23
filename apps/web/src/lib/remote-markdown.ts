import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const FETCH_TIMEOUT_MS = 10_000
const RETRY_DELAYS_MS = [500, 1_500]

export const BACKUP_DIRECTORY = '.cache/sources'
export const PUBLISHED_DIRECTORY = 'sources'

export interface SourceSnapshot {
  source: string
  fetchedAt: string
  markdown: string
}

interface RemoteMarkdownOptions {
  id: string
  source: string
  siteUrl: string | undefined
  backupDirectory?: string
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

export async function loadRemoteMarkdown({
  id,
  source,
  siteUrl,
  backupDirectory = BACKUP_DIRECTORY,
  retryDelaysMs = RETRY_DELAYS_MS,
}: RemoteMarkdownOptions): Promise<SourceSnapshot> {
  try {
    const markdown = await fetchWithRetry(source, retryDelaysMs)
    return { source, fetchedAt: new Date().toISOString(), markdown }
  } catch (error) {
    const backup =
      (await readLocalBackup(id, source, backupDirectory)) ??
      (await fetchPublishedBackup(id, source, siteUrl))
    if (!backup) {
      throw new Error(`Cannot load the README of "${id}" and no earlier copy exists`, {
        cause: error,
      })
    }
    console.warn(`[sources] ${id}: using the copy from ${backup.fetchedAt} (${describe(error)})`)
    return backup
  }
}

async function fetchWithRetry(url: string, delaysMs: readonly number[]): Promise<string> {
  for (const delayMs of delaysMs) {
    try {
      return await fetchText(url)
    } catch (error) {
      if (error instanceof HttpError && !error.isRetryable) throw error
      await sleep(delayMs)
    }
  }
  return fetchText(url)
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  if (!response.ok) throw new HttpError(url, response.status)
  return response.text()
}

async function readLocalBackup(id: string, source: string, directory: string) {
  try {
    return parseSnapshot(await readFile(join(directory, `${id}.json`), 'utf8'), source)
  } catch {
    return undefined
  }
}

async function fetchPublishedBackup(id: string, source: string, siteUrl: string | undefined) {
  if (siteUrl === undefined) return undefined
  try {
    const url = new URL(`/${PUBLISHED_DIRECTORY}/${id}.json`, siteUrl)
    return parseSnapshot(await fetchText(url.href), source)
  } catch {
    return undefined
  }
}

function parseSnapshot(json: string, expectedSource: string): SourceSnapshot | undefined {
  const value: unknown = JSON.parse(json)
  if (typeof value !== 'object' || value === null) return undefined
  const { source, fetchedAt, markdown } = value as Partial<Record<keyof SourceSnapshot, unknown>>
  if (source !== expectedSource) return undefined
  if (typeof fetchedAt !== 'string' || typeof markdown !== 'string') return undefined
  return { source, fetchedAt, markdown }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
