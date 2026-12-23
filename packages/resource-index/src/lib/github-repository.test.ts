import { describe, expect, it } from 'vitest'
import {
  parseRepository,
  repositoriesOf,
  repositoryHeaders,
  summarizeRepository,
} from './github-repository'

const response = {
  full_name: 'o/r',
  html_url: 'https://github.com/o/r',
  stargazers_count: 1234,
  language: 'Rust',
  license: { spdx_id: 'MIT' },
  pushed_at: '2026-12-01T00:00:00Z',
  archived: false,
  permissions: { admin: true },
}
const read = (overrides: object = {}) =>
  parseRepository(summarizeRepository(JSON.stringify({ ...response, ...overrides })))

it('lists each repository once, starting with the project url', () => {
  const raw = 'https://raw.githubusercontent.com'
  expect(
    repositoriesOf({
      url: 'https://github.com/o/main',
      sources: [`${raw}/O/Main/HEAD/README.md`, `${raw}/o/docs/HEAD/a.md`],
    }),
  ).toEqual(['o/main', 'o/docs'])
  expect(repositoriesOf({ url: 'https://example.com/o/r', sources: [] })).toEqual([])
})

describe('repository summary', () => {
  it('publishes only the fields the card needs', () => {
    expect(summarizeRepository(JSON.stringify(response))).not.toContain('permissions')
    expect(read()).toMatchObject({ name: 'o/r', stars: 1234, language: 'Rust', isArchived: false })
  })

  it('tells known, unrecognized and missing licenses apart', () => {
    expect(read().license).toEqual({ kind: 'known', id: 'MIT' })
    expect(read({ license: { spdx_id: 'NOASSERTION' } }).license).toEqual({ kind: 'other' })
    expect(read({ license: null }).license).toEqual({ kind: 'none' })
  })
})

it('sends a token only when there is one', () => {
  expect(repositoryHeaders(undefined)).not.toHaveProperty('Authorization')
  expect(repositoryHeaders('abc')).toHaveProperty('Authorization', 'Bearer abc')
})
