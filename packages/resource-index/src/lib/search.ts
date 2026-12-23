const PAGEFIND_URL = '/pagefind/pagefind.js'
const MAX_RESULTS = 10

interface PagefindResultData {
  url: string
  excerpt: string
  meta: Record<string, string | undefined>
}

interface Pagefind {
  options(options: { excerptLength: number }): Promise<void>
  search(query: string): Promise<{ results: { data(): Promise<PagefindResultData> }[] }>
}

export interface ExcerptPart {
  text: string
  isMatch: boolean
}

export interface SearchResult {
  url: string
  title: string
  subtitle: string | undefined
  excerpt: ExcerptPart[]
}

let pagefind: Promise<Pagefind> | undefined

export function loadSearch(): Promise<Pagefind> {
  pagefind ??= import(/* @vite-ignore */ PAGEFIND_URL).then(async (module: Pagefind) => {
    await module.options({ excerptLength: 20 })
    return module
  })
  return pagefind
}

export async function search(query: string): Promise<SearchResult[]> {
  const engine = await loadSearch()
  const { results } = await engine.search(query)
  const pages = await Promise.all(results.slice(0, MAX_RESULTS).map((result) => result.data()))
  return pages
    .map(({ url, excerpt, meta }) => ({
      url,
      title: meta['title'] ?? url,
      subtitle: meta['subtitle'],
      excerpt: parseExcerpt(excerpt),
    }))
    .filter((result) => isRelevant(query, result.excerpt))
}

// Pagefind shortens unknown words until something matches, down to a single letter.
export function isRelevant(query: string, excerpt: readonly ExcerptPart[]): boolean {
  if (query.length === 1) return true
  return excerpt.some(
    ({ text, isMatch }) => isMatch && /[\p{L}\p{N}]{2}|\p{Script=Han}/u.test(text),
  )
}

export function parseExcerpt(html: string): ExcerptPart[] {
  return html
    .split(/<mark>(.*?)<\/mark>/s)
    .map((part, index) => ({ text: decodeEntities(part), isMatch: index % 2 === 1 }))
    .filter(({ text }) => text !== '')
}

const ENTITIES: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => ENTITIES[entity] ?? entity)
}
