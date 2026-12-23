import type { Localized } from './lib/i18n'

interface SiteConfig {
  name: string
  url: string | undefined
  tagline: Localized<string>
}

export const site: SiteConfig = {
  name: 'Explore',
  url: undefined,
  tagline: {
    en: 'Resources I found interesting.',
    'zh-hant': '記一些我覺得有趣的資源。',
  },
}
