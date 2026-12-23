import type { Localized } from './lib/i18n'

interface Catalog {
  id: string
  label: Localized<string>
}

export const catalogs = [
  { id: 'cli', label: { en: 'Command line', 'zh-hant': '命令列工具' } },
  { id: 'web', label: { en: 'Web development', 'zh-hant': '網站開發' } },
  { id: 'ai', label: { en: 'AI', 'zh-hant': 'AI' } },
] as const satisfies readonly Catalog[]

export type CatalogId = (typeof catalogs)[number]['id']

export const catalogIds: readonly CatalogId[] = catalogs.map(({ id }) => id)
