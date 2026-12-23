import { getCollection } from 'astro:content'
import { backupDirectory, site } from 'virtual:resource-index'
import type { ResourceData, UserData } from '../collections'
import {
  parseRepository,
  repositoriesOf,
  repositoryApiUrl,
  repositoryHeaders,
  summarizeRepository,
  type Repository,
} from './github-repository'
import { messages, type Locale } from './i18n'
import { assertKnownResources, type Recommender } from './recommendations'
import { loadRemoteContent, type Snapshot } from './remote-content'
import {
  byOrder,
  localizeResource,
  mergeResources,
  type LocalizedResource,
  type Resource,
} from './resources'

interface Entry<Data> {
  id: string
  body?: string
  data: Data
}

export interface CatalogGroup {
  /** Empty for the group of resources without a catalog. */
  id: string
  label: string
  resources: LocalizedResource[]
}

export async function getResources(): Promise<Resource[]> {
  const entries: Entry<ResourceData>[] = await getCollection('resources')
  return mergeResources(entries.map(({ id, body, data }) => ({ name: id, body: body ?? '', data })))
}

export async function getRecommenders(): Promise<Recommender[]> {
  const [entries, resources]: [Entry<UserData>[], Resource[]] = await Promise.all([
    getCollection('users'),
    getResources(),
  ])
  const recommenders = entries.map(({ id, data }) => ({
    username: id,
    name: data.name ?? id,
    url: data.url,
    recommendations: data.recommends,
  }))
  assertKnownResources(recommenders, new Set(resources.map(({ id }) => id)))
  return recommenders.toSorted((a, b) => a.name.localeCompare(b.name))
}

export function groupByCatalog(resources: readonly Resource[], locale: Locale): CatalogGroup[] {
  const localized = resources.map((resource) => localizeResource(resource, locale))
  return [
    ...site.catalogs.map(({ id, label }) => ({ id, label: label[locale] })),
    { id: '', label: messages[locale].otherResources },
  ]
    .map(({ id, label }) => ({
      id,
      label,
      resources: localized.filter(({ catalog = '' }) => catalog === id).toSorted(byOrder),
    }))
    .filter((group) => group.resources.length > 0)
}

const snapshots = new Map<string, Promise<Snapshot | undefined>>()

export function getDocuments({ id, sources }: Resource): Promise<Snapshot[]> {
  return Promise.all(
    sources.map((source) =>
      remember(id, source, () =>
        loadRemoteContent({ id, source, siteUrl: site.url, backupDirectory }),
      ),
    ),
  )
}

export async function getRepositories(resource: Resource): Promise<Repository[]> {
  return (await getRepositorySnapshots(resource)).map(({ content }) => parseRepository(content))
}

export async function getAllSnapshots(resource: Resource): Promise<Snapshot[]> {
  const [documents, repositories] = await Promise.all([
    getDocuments(resource),
    getRepositorySnapshots(resource),
  ])
  return [...documents, ...repositories]
}

async function getRepositorySnapshots(resource: Resource): Promise<Snapshot[]> {
  const { id } = resource
  const results = await Promise.all(
    repositoriesOf(resource).map((repository) => {
      const source = repositoryApiUrl(repository)
      return remember(id, source, () =>
        loadRemoteContent({
          id,
          source,
          siteUrl: site.url,
          backupDirectory,
          headers: repositoryHeaders(process.env['GITHUB_TOKEN']),
          transform: summarizeRepository,
        }).catch((error: unknown) => {
          const reason = error instanceof Error ? error.message : String(error)
          console.warn(`[sources] ${id}: no card for ${repository} (${reason})`)
          return undefined
        }),
      )
    }),
  )
  return results.filter((snapshot) => snapshot !== undefined)
}

function remember<Result extends Snapshot | undefined>(
  id: string,
  source: string,
  load: () => Promise<Result>,
): Promise<Result> {
  const key = `${id} ${source}`
  const pending = (snapshots.get(key) as Promise<Result> | undefined) ?? load()
  snapshots.set(key, pending)
  pending.catch(() => snapshots.delete(key))
  return pending
}
