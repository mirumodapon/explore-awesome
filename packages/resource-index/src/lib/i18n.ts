export const LOCALES = ['en', 'zh-hant'] as const
export type Locale = (typeof LOCALES)[number]
export type Localized<T> = Record<Locale, T>

export const DEFAULT_LOCALE: Locale = 'en'

export const HTML_LANG: Localized<string> = { en: 'en', 'zh-hant': 'zh-Hant' }

export const LOCALE_NAMES: Localized<string> = { en: 'English', 'zh-hant': '中文' }

const en = {
  menu: 'Menu',
  close: 'Close',
  skipToContent: 'Skip to content',
  resources: 'Resources',
  otherResources: 'Other',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  search: 'Search',
  searchEmpty: 'Nothing found',
  searchUnavailable: 'Search only works on a built site. Run pnpm build, then pnpm preview.',
  recommendations: 'Recommendations',
  recommendationsSubtitle: 'Resources other people recommend.',
  recommendedBy: 'Recommended by',
  onlyAvailableIn: 'Only available in Chinese',
  taggedWith: 'Tag: ',
  website: 'Website',
  contentFrom: 'From',
  stars: 'Stars',
  license: 'License',
  noLicense: 'No license',
  otherLicense: 'Other license',
  language: 'Language',
  lastPush: 'Last push',
  archived: 'Archived',
}

export type Messages = typeof en

export const messages: Localized<Messages> = {
  en,
  'zh-hant': {
    menu: '選單',
    close: '關閉',
    skipToContent: '跳到內文',
    resources: '資源',
    otherResources: '其他',
    expandAll: '全部展開',
    collapseAll: '全部收折',
    search: '搜尋',
    searchEmpty: '找不到',
    searchUnavailable: '搜尋只能在 build 後使用。請先執行 pnpm build，再執行 pnpm preview。',
    recommendations: '使用者推薦',
    recommendationsSubtitle: '其他人推薦的資源。',
    recommendedBy: '推薦人',
    onlyAvailableIn: '目前只有英文版',
    taggedWith: '標籤：',
    website: '網站',
    contentFrom: '來源',
    stars: '星號數',
    license: '授權',
    noLicense: '未標示授權',
    otherLicense: '其他授權',
    language: '程式語言',
    lastPush: '最後更新',
    archived: '已封存',
  },
}

export function localizedPath(locale: Locale, path = '/'): string {
  return locale === DEFAULT_LOCALE ? path : `/${locale}${path}`
}

export function localeParam(locale: Locale): string | undefined {
  return locale === DEFAULT_LOCALE ? undefined : locale
}
