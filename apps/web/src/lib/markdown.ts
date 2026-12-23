import rehypeShiki from '@shikijs/rehype'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import type { GitHubSource } from './github-source'
import {
  rehypeCallouts,
  rehypePrefixIds,
  rehypeRemoveLeadingTitle,
  rehypeResolveGitHubUrls,
} from './rehype-plugins'

const FRONTMATTER = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/

// remark-rehype already prefixes footnote ids; prefixing twice breaks their links.
const remoteSchema = { ...defaultSchema, clobberPrefix: '' }

export async function renderMarkdown(markdown: string): Promise<string> {
  return String(await finish(createParser(), '').process(markdown))
}

export async function renderRemoteMarkdown(
  markdown: string,
  source: GitHubSource,
  idPrefix = '',
): Promise<string> {
  const parser = createParser()
    .use(rehypeSanitize, remoteSchema)
    .use(rehypeResolveGitHubUrls, source)
  return String(await finish(parser, idPrefix).process(markdown.replace(FRONTMATTER, '')))
}

function createParser() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
}

function finish(parser: ReturnType<typeof createParser>, idPrefix: string) {
  return parser
    .use(rehypeRemoveLeadingTitle)
    .use(rehypeSlug)
    .use(rehypePrefixIds, idPrefix)
    .use(rehypeCallouts)
    .use(rehypeShiki, {
      themes: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
      defaultColor: 'light-dark()',
      fallbackLanguage: 'text',
      // Without an empty list the plugin loads every bundled grammar, which takes seconds.
      langs: [],
      lazy: true,
    })
    .use(rehypeStringify)
}
