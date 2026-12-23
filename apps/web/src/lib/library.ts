import { getCollection } from 'astro:content'
import { catalogs, type CatalogId } from '../catalogs'
import { site } from '../site'
import type { Locale } from './i18n'
import { assertKnownResources, type Recommender } from './recommendations'
import { loadRemoteMarkdown, type SourceSnapshot } from './remote-markdown'
import {
  localizeResource,
  mergeResources,
  type LocalizedResource,
  type Resource,
} from './resources'

export type LibraryResource = Resource<CatalogId>
export type LocalizedLibraryResource = LocalizedResource<CatalogId>

export interface CatalogGroup {
  id: CatalogId
  label: string
  resources: LocalizedLibraryResource[]
}

export async function getResources(): Promise<LibraryResource[]> {
  const entries = await getCollection('resources')
  return mergeResources(entries.map(({ id, body, data }) => ({ name: id, body: body ?? '', data })))
}

export async function getRecommenders(): Promise<Recommender[]> {
  const [entries, resources] = await Promise.all([getCollection('users'), getResources()])
  const recommenders = entries.map(({ id, data }) => ({
    username: id,
    name: data.name ?? id,
    url: data.url,
    recommendations: data.recommends,
  }))
  assertKnownResources(recommenders, new Set(resources.map(({ id }) => id)))
  return recommenders.toSorted((a, b) => a.name.localeCompare(b.name))
}

export function groupByCatalog(
  resources: readonly LibraryResource[],
  locale: Locale,
  compare: (a: LocalizedLibraryResource, b: LocalizedLibraryResource) => number,
): CatalogGroup[] {
  const localized = resources.map((resource) => localizeResource(resource, locale))
  return catalogs
    .map(({ id, label }) => ({
      id,
      label: label[locale],
      resources: localized.filter(({ catalog }) => catalog === id).toSorted(compare),
    }))
    .filter((group) => group.resources.length > 0)
}

export const byTitle = (a: LocalizedLibraryResource, b: LocalizedLibraryResource) =>
  a.title.localeCompare(b.title)

export const byNewest = (a: LocalizedLibraryResource, b: LocalizedLibraryResource) =>
  b.date.getTime() - a.date.getTime() || byTitle(a, b)

const snapshots = new Map<string, Promise<SourceSnapshot>>()

export function getSnapshots({ id, sources }: LibraryResource): Promise<SourceSnapshot[]> {
  return Promise.all(sources.map((source) => getSnapshot(id, source)))
}

function getSnapshot(id: string, source: string): Promise<SourceSnapshot> {
  const key = `${id} ${source}`
  const pending = snapshots.get(key) ?? loadRemoteMarkdown({ id, source, siteUrl: site.url })
  snapshots.set(key, pending)
  pending.catch(() => snapshots.delete(key))
  return pending
}
