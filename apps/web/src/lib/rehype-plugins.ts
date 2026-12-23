import type { Element, Root } from 'hast'
import { toString } from 'hast-util-to-string'
import { EXIT, visit } from 'unist-util-visit'
import type { GitHubSource } from './github-source'

const HEADING = /^h[1-6]$/
const CALLOUT_MARKER = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\S\n]*(?:\n|$)/i

export function rehypeRemoveLeadingTitle() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      if (!HEADING.test(node.tagName)) return
      if (node.tagName === 'h1' && parent && index !== undefined) parent.children.splice(index, 1)
      return EXIT
    })
  }
}

export function rehypeCallouts() {
  return (tree: Root) => {
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'blockquote') return
      const paragraph = node.children.find((child) => child.type === 'element')
      const text = paragraph?.children[0]
      if (paragraph?.tagName !== 'p' || text?.type !== 'text') return

      const marker = CALLOUT_MARKER.exec(text.value)
      const kind = marker?.[1]?.toLowerCase()
      if (!marker || !kind) return

      text.value = text.value.slice(marker[0].length)
      if (toString(paragraph) === '' && paragraph.children.length === 1) {
        node.children.splice(node.children.indexOf(paragraph), 1)
      }
      node.tagName = 'div'
      node.properties = { className: ['callout', `callout-${kind}`] }
      node.children.unshift(calloutTitle(kind))
    })
  }
}

function calloutTitle(kind: string): Element {
  return {
    type: 'element',
    tagName: 'p',
    properties: { className: ['callout-title'] },
    children: [{ type: 'text', value: kind.charAt(0).toUpperCase() + kind.slice(1) }],
  }
}

export function rehypeResolveGitHubUrls(source: GitHubSource) {
  return (tree: Root) => {
    visit(tree, 'element', (node) => {
      rewrite(node, 'href', (value) => resolve(value, source.blobUrl, source.blobRoot))
      rewrite(node, 'src', (value) => resolve(value, source.rawUrl, source.rawRoot))
      rewrite(node, 'srcSet', (value) =>
        value.replace(
          /(^|,\s+)(\S+)/g,
          (_, separator: string, url: string) =>
            separator + resolve(url, source.rawUrl, source.rawRoot),
        ),
      )
    })
  }
}

export function rehypePrefixIds(prefix: string) {
  return (tree: Root) => {
    visit(tree, 'element', (node) => {
      rewrite(node, 'id', (id) => prefix + id)
      rewrite(node, 'name', (name) => prefix + name)
      rewrite(node, 'href', (href) =>
        href.startsWith('#') && href.length > 1 ? `#${prefix}${href.slice(1)}` : href,
      )
      const describedBy = node.properties['ariaDescribedBy']
      if (Array.isArray(describedBy)) {
        node.properties['ariaDescribedBy'] = describedBy.map((id) => `${prefix}${id}`)
      }
    })
  }
}

function rewrite(node: Element, property: string, transform: (value: string) => string) {
  const value = node.properties[property]
  if (typeof value === 'string') node.properties[property] = transform(value)
}

function resolve(url: string, documentUrl: string, repositoryRoot: string): string {
  if (url.startsWith('#')) return url
  const isRepositoryAbsolute = url.startsWith('/') && !url.startsWith('//')
  const base = isRepositoryAbsolute ? repositoryRoot : documentUrl
  const relative = isRepositoryAbsolute ? url.slice(1) : url
  return URL.canParse(relative, base) ? new URL(relative, base).href : url
}
