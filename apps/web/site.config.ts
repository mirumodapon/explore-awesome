import { defineSite } from '@repo/resource-index'

export const site = defineSite({
  name: 'Explore',
  tagline: {
    en: 'Resources I found interesting.',
    'zh-hant': '記一些我覺得有趣的資源。',
  },
  catalogs: [
    { id: 'cli', label: { en: 'Command line', 'zh-hant': '命令列工具' } },
    { id: 'web', label: { en: 'Web development', 'zh-hant': '網站開發' } },
    { id: 'ai', label: { en: 'AI', 'zh-hant': 'AI' } },
  ],
})
