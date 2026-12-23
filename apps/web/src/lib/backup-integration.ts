import type { AstroIntegration } from 'astro'
import { cp } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BACKUP_DIRECTORY, PUBLISHED_DIRECTORY } from './remote-markdown'

export function preserveSourceBackups(): AstroIntegration {
  let output: string

  return {
    name: 'preserve-source-backups',
    hooks: {
      'astro:config:done': ({ config }) => {
        output = fileURLToPath(config.outDir)
      },
      // Astro empties dist after this hook, so the previous copies must be saved here.
      'astro:build:start': async ({ logger }) => {
        try {
          await cp(join(output, PUBLISHED_DIRECTORY), BACKUP_DIRECTORY, { recursive: true })
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
          logger.info('No previous build to keep README copies from')
        }
      },
    },
  }
}
