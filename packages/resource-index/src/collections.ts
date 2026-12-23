import { defineCollection } from 'astro/content/config'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import type { SiteConfig } from './config'
import { parseGitHubSource } from './lib/github-source'

const webUrl = z.url({ protocol: /^https?$/ })

const githubUrl = z.string().refine((url) => parseGitHubSource(url) !== undefined, {
  message: 'must look like https://raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>.md',
})

const resourceSchema = (catalogIds: readonly string[]) =>
  z.strictObject({
    title: z.string().min(1),
    subtitle: z.string().min(1).optional(),
    catalog: z.enum(catalogIds).optional(),
    tags: z
      .array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use lowercase words and hyphens'))
      .optional(),
    date: z.date().optional(),
    order: z.number().optional(),
    sources: z
      .union([githubUrl.transform((url) => [url]), z.array(githubUrl).min(1)])
      .refine((urls) => new Set(urls).size === urls.length, { message: 'must not repeat a url' })
      .optional(),
    url: webUrl.optional(),
  })

const userSchema = z.strictObject({
  name: z.string().min(1).optional(),
  url: webUrl.optional(),
  recommends: z
    .array(
      z.union([
        z.string().transform((resource) => ({ resource, note: undefined })),
        z.strictObject({ resource: z.string(), note: z.string().min(1).optional() }),
      ]),
    )
    .min(1),
})

export type ResourceData = z.infer<ReturnType<typeof resourceSchema>>
export type UserData = z.infer<typeof userSchema>

export function defineCollections({ catalogs }: SiteConfig) {
  return {
    resources: defineCollection({
      loader: glob({
        base: './src/content/resources',
        pattern: '*.md',
        generateId: ({ entry }) => entry.replace(/\.md$/, ''),
      }),
      schema: resourceSchema(catalogs.map(({ id }) => id)),
    }),
    users: defineCollection({
      loader: glob({
        base: './src/content/users',
        pattern: '*.yaml',
        generateId: ({ entry }) => entry.replace(/\.yaml$/, ''),
      }),
      schema: userSchema,
    }),
  }
}
