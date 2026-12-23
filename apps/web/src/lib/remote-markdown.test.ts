import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadRemoteMarkdown, type SourceSnapshot } from './remote-markdown'

const source = 'https://raw.githubusercontent.com/o/r/main/README.md'
const siteUrl = 'https://site.example'
const snapshot = (markdown: string, from = source): SourceSnapshot => ({
  source: from,
  fetchedAt: '2026-12-01T00:00:00.000Z',
  markdown,
})

let backupDirectory: string

beforeEach(async () => {
  backupDirectory = await mkdtemp(join(tmpdir(), 'sources-'))
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await rm(backupDirectory, { recursive: true })
})

function stubFetch(responses: Record<string, () => Response>) {
  const mock = vi.fn(async (url: string) => responses[url]?.() ?? new Response('', { status: 404 }))
  vi.stubGlobal('fetch', mock)
  return mock
}

const load = (url: string | undefined = undefined) =>
  loadRemoteMarkdown({
    id: 'resource',
    source,
    siteUrl: url,
    backupDirectory,
    retryDelaysMs: [0, 0],
  })

const saveBackup = (...value: SourceSnapshot[]) =>
  writeFile(join(backupDirectory, 'resource.json'), JSON.stringify(value))

describe('loadRemoteMarkdown', () => {
  it('prefers GitHub over an earlier copy', async () => {
    await saveBackup(snapshot('old'))
    stubFetch({ [source]: () => new Response('new') })
    expect((await load()).markdown).toBe('new')
  })

  it('retries server errors but not missing files', async () => {
    const failing = stubFetch({ [source]: () => new Response('', { status: 503 }) })
    await expect(load()).rejects.toThrow('README.md for "resource"')
    expect(failing).toHaveBeenCalledTimes(3)

    const missing = stubFetch({})
    await expect(load()).rejects.toThrow('README.md for "resource"')
    expect(missing).toHaveBeenCalledTimes(1)
  })

  it('falls back to the previous build and reports it', async () => {
    await saveBackup(snapshot('from dist'))
    stubFetch({})
    expect((await load()).markdown).toBe('from dist')
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('2026-12-01'))
  })

  it('falls back to the published site when there is no local copy', async () => {
    stubFetch({
      [`${siteUrl}/sources/resource.json`]: () => Response.json([snapshot('from site')]),
    })
    expect((await load(siteUrl)).markdown).toBe('from site')
  })

  it('picks the copy that belongs to the source', async () => {
    const other = 'https://raw.githubusercontent.com/o/r/main/GUIDE.md'
    await saveBackup(snapshot('guide', other), snapshot('readme'))
    stubFetch({})
    expect((await load()).markdown).toBe('readme')
  })

  it('ignores a copy of a different source', async () => {
    await saveBackup(snapshot('other', 'https://raw.githubusercontent.com/x/y/main/README.md'))
    stubFetch({})
    await expect(load()).rejects.toThrow('no earlier copy')
  })
})
