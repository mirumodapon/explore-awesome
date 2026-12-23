import { getCollection } from 'astro:content'
import { backupDirectory, site } from 'virtual:resource-index'
import type { ResourceData, UserData } from '../collections'
import type { Locale } from './i18n'
import { assertKnownResources, type Recommender } from './recommendations'
import { loadRemoteMarkdown, type SourceSnapshot } from './remote-markdown'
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
  return site.catalogs
    .map(({ id, label }) => ({
      id,
      label: label[locale],
      resources: localized.filter(({ catalog }) => catalog === id).toSorted(byOrder),
    }))
    .filter((group) => group.resources.length > 0)
}

const snapshots = new Map<string, Promise<SourceSnapshot>>()

export function getSnapshots({ id, sources }: Resource): Promise<SourceSnapshot[]> {
  return Promise.all(sources.map((source) => getSnapshot(id, source)))
}

function getSnapshot(id: string, source: string): Promise<SourceSnapshot> {
  const key = `${id} ${source}`
  const pending =
    snapshots.get(key) ?? loadRemoteMarkdown({ id, source, siteUrl: site.url, backupDirectory })
  snapshots.set(key, pending)
  pending.catch(() => snapshots.delete(key))
  return pending
}
