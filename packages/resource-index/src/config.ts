import type { Localized } from './lib/i18n'

export interface CatalogConfig {
  id: string
  label: Localized<string>
}

export interface SiteConfig {
  name: string
  tagline: Localized<string>
  catalogs: readonly CatalogConfig[]
  /** Public address of the site. Enables canonical links and the published copy of sources. */
  url?: string
}

export function defineSite(config: SiteConfig): SiteConfig {
  return config
}
