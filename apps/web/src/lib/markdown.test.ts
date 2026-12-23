import { describe, expect, it } from 'vitest'
import { requireGitHubSource } from './github-source'
import { renderMarkdown, renderRemoteMarkdown } from './markdown'

const source = requireGitHubSource('https://raw.githubusercontent.com/o/r/main/docs/a.md')
const renderRemote = (markdown: string) => renderRemoteMarkdown(markdown, source)

describe('renderMarkdown', () => {
  it('removes only a leading h1', async () => {
    expect(await renderMarkdown('# Title\n\ntext')).not.toContain('<h1')
    expect(await renderMarkdown('## Intro\n\n# Later')).toContain('<h1')
  })

  it('highlights code and tolerates unknown languages', async () => {
    expect(await renderMarkdown('```ts\nconst a = 1\n```')).toContain('light-dark(')
    expect(await renderMarkdown('```nope\nhello\n```')).toContain('hello')
  })

  it('turns GitHub alerts into callouts', async () => {
    const html = await renderMarkdown('> [!WARNING]\n> careful')
    expect(html).toContain('class="callout callout-warning"')
    expect(html).toContain('careful')
    expect(html).not.toContain('[!WARNING]')
  })
})

describe('renderRemoteMarkdown', () => {
  it('removes scripts, event handlers and script urls', async () => {
    const html = await renderRemote(
      '<script>alert(1)</script><img src="x.png" onerror="alert(1)">\n\n[x](javascript:alert(1))',
    )
    expect(html).not.toMatch(/script|onerror/)
  })

  it('resolves relative urls against the source repository', async () => {
    const html = await renderRemote(
      '[a](./b.md) [root](/LICENSE) [here](#top) ![i](../i.png)\n\n<picture><source srcset="d.png 1x, /e.png 2x"></picture>',
    )
    expect(html).toContain('href="https://github.com/o/r/blob/main/docs/b.md"')
    expect(html).toContain('href="https://github.com/o/r/blob/main/LICENSE"')
    expect(html).toContain('href="#top"')
    expect(html).toContain('src="https://raw.githubusercontent.com/o/r/main/i.png"')
    expect(html).toContain(
      'srcset="https://raw.githubusercontent.com/o/r/main/docs/d.png 1x, https://raw.githubusercontent.com/o/r/main/e.png 2x"',
    )
  })

  it('keeps anchors of several documents on one page apart', async () => {
    const html = await renderRemoteMarkdown('## Usage\n\n[go](#usage)', source, 'source-2-')
    expect(html).toContain('id="source-2-usage"')
    expect(html).toContain('href="#source-2-usage"')
  })

  it('drops frontmatter and leaves template syntax untouched', async () => {
    const html = await renderRemote('---\ntitle: secret\n---\n{{ value }}')
    expect(html).toContain('{{ value }}')
    expect(html).not.toContain('secret')
  })
})
