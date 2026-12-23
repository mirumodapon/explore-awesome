import { DEFAULT_LOCALE, LOCALES, type Locale } from './i18n'

const RESOURCE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const RESERVED_IDS: ReadonlySet<string> = new Set([
  ...LOCALES,
  '404',
  'pagefind',
  'sources',
  'tags',
  'users',
])

interface SharedFields {
  catalog?: string | undefined
  tags?: string[] | undefined
  date?: Date | undefined
  order?: number | undefined
  sources?: string[] | undefined
  url?: string | undefined
}

export interface ResourceFile {
  name: string
  body: string
  data: SharedFields & { title: string; subtitle?: string | undefined }
}

export interface ResourceContent {
  title: string
  subtitle: string | undefined
  body: string
}

export interface Resource {
  id: string
  catalog: string
  tags: string[]
  date: Date
  order: number | undefined
  sources: string[]
  url: string | undefined
  content: Partial<Record<Locale, ResourceContent>>
}

export interface LocalizedResource extends Resource {
  contentLocale: Locale
  title: string
  subtitle: string | undefined
  body: string
}

export function mergeResources(files: readonly ResourceFile[]): Resource[] {
  const byId = new Map<string, Partial<Record<Locale, ResourceFile>>>()
  for (const file of files) {
    const { id, locale } = parseFileName(file.name)
    const variants = byId.get(id) ?? {}
    variants[locale] = file
    byId.set(id, variants)
  }
  return [...byId].map(([id, variants]) => mergeVariants(id, variants))
}

export function localizeResource(resource: Resource, locale: Locale): LocalizedResource {
  for (const contentLocale of [locale, ...LOCALES]) {
    const content = resource.content[contentLocale]
    if (content) return { ...resource, ...content, contentLocale }
  }
  throw new Error(`Resource "${resource.id}" has no content`)
}

export function byOrder(a: LocalizedResource, b: LocalizedResource): number {
  const [first, second] = [a.order ?? Infinity, b.order ?? Infinity]
  return first === second ? a.title.localeCompare(b.title, 'en') : first - second
}

function parseFileName(name: string): { id: string; locale: Locale } {
  const suffix = LOCALES.find((locale) => name.endsWith(`.${locale}`))
  const id = suffix ? name.slice(0, -suffix.length - 1) : name
  if (!RESOURCE_ID.test(id) || RESERVED_IDS.has(id)) {
    throw new Error(
      `Invalid resource file name "${name}.md": use lowercase words joined by hyphens`,
    )
  }
  return { id, locale: suffix ?? DEFAULT_LOCALE }
}

function mergeVariants(id: string, variants: Partial<Record<Locale, ResourceFile>>): Resource {
  const files = LOCALES.flatMap((locale) => variants[locale] ?? [])
  const shared = <Key extends keyof SharedFields>(key: Key) =>
    files.find(({ data }) => data[key] !== undefined)?.data[key]

  const catalog = shared('catalog')
  const date = shared('date')
  if (catalog === undefined) throw new Error(`Resource "${id}" is missing "catalog"`)
  if (date === undefined) throw new Error(`Resource "${id}" is missing "date"`)

  const content: Resource['content'] = {}
  for (const locale of LOCALES) {
    const file = variants[locale]
    if (!file) continue
    content[locale] = {
      title: file.data.title,
      subtitle: file.data.subtitle,
      body: file.body,
    }
  }

  return {
    id,
    catalog,
    date,
    order: shared('order'),
    tags: shared('tags') ?? [],
    sources: shared('sources') ?? [],
    url: shared('url'),
    content,
  }
}
