import react from '@astrojs/react'
import { defineConfig } from 'astro/config'
import { preserveSourceBackups } from './src/lib/backup-integration'
import { site } from './src/site'

export default defineConfig({
  ...(site.url === undefined ? {} : { site: site.url }),
  integrations: [react(), preserveSourceBackups()],
})
