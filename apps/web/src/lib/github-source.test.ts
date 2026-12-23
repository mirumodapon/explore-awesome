import { expect, it } from 'vitest'
import { parseGitHubSource } from './github-source'

it('derives raw and blob locations', () => {
  expect(parseGitHubSource('https://raw.githubusercontent.com/o/r/main/docs/a.md')).toEqual({
    label: 'o/r/docs/a.md',
    rawUrl: 'https://raw.githubusercontent.com/o/r/main/docs/a.md',
    rawRoot: 'https://raw.githubusercontent.com/o/r/main/',
    blobUrl: 'https://github.com/o/r/blob/main/docs/a.md',
    blobRoot: 'https://github.com/o/r/blob/main/',
  })
})

it('supports qualified refs', () => {
  const source = parseGitHubSource('https://raw.githubusercontent.com/o/r/refs/heads/main/a.md')
  expect(source?.rawRoot).toBe('https://raw.githubusercontent.com/o/r/refs/heads/main/')
})

it.each([
  'not a url',
  'http://raw.githubusercontent.com/o/r/main/a.md',
  'https://example.com/o/r/main/a.md',
  'https://raw.githubusercontent.com/o/r/main',
])('rejects %s', (source) => {
  expect(parseGitHubSource(source)).toBeUndefined()
})
