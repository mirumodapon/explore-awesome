import { expect, it } from 'vitest'
import { assertKnownResources, recommendersOf, type Recommender } from './recommendations'

const user = (username: string, ...resources: string[]): Recommender => ({
  username,
  name: username,
  url: undefined,
  recommendations: resources.map((resource) => ({ resource, note: undefined })),
})

it('rejects unknown and repeated resources', () => {
  const known = new Set(['fzf'])
  expect(() => assertKnownResources([user('miru', 'fzf')], known)).not.toThrow()
  expect(() => assertKnownResources([user('miru', 'nope')], known)).toThrow(
    'users/miru.yaml recommends unknown resource "nope"',
  )
  expect(() => assertKnownResources([user('miru', 'fzf', 'fzf')], known)).toThrow('more than once')
})

it('finds everyone who recommends a resource', () => {
  const users = [user('a', 'fzf'), user('b', 'ripgrep'), user('c', 'ripgrep', 'fzf')]
  expect(recommendersOf('fzf', users).map(({ username }) => username)).toEqual(['a', 'c'])
})
