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

interface SharedFields<Catalog extends string> {
  catalog?: Catalog | undefined
  tags?: string[] | undefined
  date?: Date | undefined
  order?: number | undefined
  sources?: string[] | undefined
  url?: string | undefined
}

export interface ResourceFile<Catalog extends string = string> {
  name: string
  body: string
  data: SharedFields<Catalog> & { title: string; subtitle?: string | undefined }
}

export interface ResourceContent {
  title: string
  subtitle: string | undefined
  body: string
}

export interface Resource<Catalog extends string = string> {
  id: string
  catalog: Catalog
  tags: string[]
  date: Date
  order: number | undefined
  sources: string[]
  url: string | undefined
  content: Partial<Record<Locale, ResourceContent>>
}

export interface LocalizedResource<Catalog extends string = string> extends Resource<Catalog> {
  contentLocale: Locale
  title: string
  subtitle: string | undefined
  body: string
}

export function mergeResources<Catalog extends string>(
  files: readonly ResourceFile<Catalog>[],
): Resource<Catalog>[] {
  const byId = new Map<string, Partial<Record<Locale, ResourceFile<Catalog>>>>()
  for (const file of files) {
    const { id, locale } = parseFileName(file.name)
    const variants = byId.get(id) ?? {}
    variants[locale] = file
    byId.set(id, variants)
  }
  return [...byId].map(([id, variants]) => mergeVariants(id, variants))
}

export function localizeResource<Catalog extends string>(
  resource: Resource<Catalog>,
  locale: Locale,
): LocalizedResource<Catalog> {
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

function mergeVariants<Catalog extends string>(
  id: string,
  variants: Partial<Record<Locale, ResourceFile<Catalog>>>,
): Resource<Catalog> {
  const files = LOCALES.flatMap((locale) => variants[locale] ?? [])
  const shared = <Key extends keyof SharedFields<Catalog>>(key: Key) =>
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
