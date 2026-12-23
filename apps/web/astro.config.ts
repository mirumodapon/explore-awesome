import { resourceIndex } from '@repo/resource-index'
import { defineConfig } from 'astro/config'
import { site } from './site.config'

export default defineConfig({
  integrations: [resourceIndex(site)],
})
