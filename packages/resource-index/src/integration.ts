import react from '@astrojs/react'
import type { AstroIntegration } from 'astro'
import { cp } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SiteConfig } from './config'
import { PUBLISHED_DIRECTORY } from './lib/remote-markdown'
import { buildSearchIndex } from './lib/search-index'

const VIRTUAL_MODULE = 'virtual:resource-index'

const ROUTES = {
  '/404': './pages/404.astro',
  '/[...locale]': './pages/index.astro',
  '/[...locale]/[resource]': './pages/resource.astro',
  '/[...locale]/tags/[tag]': './pages/tag.astro',
  '/[...locale]/users': './pages/users.astro',
  '/[...locale]/users/[username]': './pages/user.astro',
  [`/${PUBLISHED_DIRECTORY}/[id].json`]: './pages/sources.json.ts',
}

export function resourceIndex(site: SiteConfig): AstroIntegration {
  let backupDirectory: string
  let outputDirectory: string

  return {
    name: '@repo/resource-index',
    hooks: {
      'astro:config:setup': ({ config, injectRoute, updateConfig }) => {
        backupDirectory = fileURLToPath(new URL('.cache/sources/', config.root))
        updateConfig({
          ...(site.url === undefined ? {} : { site: site.url }),
          integrations: [react()],
          vite: { plugins: [virtualModule({ site, backupDirectory })] },
        })
        for (const [pattern, page] of Object.entries(ROUTES)) {
          injectRoute({ pattern, entrypoint: new URL(page, import.meta.url), prerender: true })
        }
      },
      'astro:config:done': ({ config }) => {
        outputDirectory = fileURLToPath(config.outDir)
      },
      // Astro empties the output after this hook, so the previous copies must be saved here.
      'astro:build:start': async ({ logger }) => {
        try {
          await cp(join(outputDirectory, PUBLISHED_DIRECTORY), backupDirectory, { recursive: true })
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
          logger.info('No previous build to keep source copies from')
        }
      },
      'astro:build:done': async ({ logger }) => {
        const pageCount = await buildSearchIndex(outputDirectory)
        logger.info(`Indexed ${pageCount} pages for search`)
      },
    },
  }
}

function virtualModule(values: Record<string, unknown>) {
  const resolvedId = `\0${VIRTUAL_MODULE}`
  return {
    name: VIRTUAL_MODULE,
    resolveId: (id: string) => (id === VIRTUAL_MODULE ? resolvedId : undefined),
    load: (id: string) =>
      id === resolvedId
        ? Object.entries(values)
            .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`)
            .join('\n')
        : undefined,
  }
}
