import { describe, expect, it } from 'vitest'
import { byOrder, localizeResource, mergeResources, type ResourceFile } from './resources'

const date = new Date('2026-12-23')
const file = (name: string, data: Partial<ResourceFile['data']> = {}): ResourceFile => ({
  name,
  body: `body of ${name}`,
  data: { title: name, ...data },
})

describe('mergeResources', () => {
  it('shares metadata between language files', () => {
    const resources = mergeResources([
      file('fzf.zh-hant'),
      file('fzf', { catalog: 'cli', date, tags: ['search'] }),
    ])
    expect(resources).toHaveLength(1)
    expect(resources[0]).toMatchObject({ id: 'fzf', catalog: 'cli', date, tags: ['search'] })
    expect(Object.keys(resources[0]!.content)).toEqual(['en', 'zh-hant'])
  })

  it.each(['Fzf', 'fzf.fr', 'tags', 'users', 'zh-hant'])('rejects the file name %s', (name) => {
    expect(() => mergeResources([file(name, { catalog: 'cli', date })])).toThrow(
      /Invalid resource file/,
    )
  })

  it('accepts a resource without a catalog', () => {
    expect(mergeResources([file('fzf', { date })])[0]!.catalog).toBeUndefined()
  })

  it('names the resource that lacks a date', () => {
    expect(() => mergeResources([file('fzf')])).toThrow('Resource "fzf" is missing "date"')
  })
})

describe('localizeResource', () => {
  const [both, english, chinese] = mergeResources([
    file('both', { catalog: 'cli', date }),
    file('both.zh-hant'),
    file('english', { catalog: 'cli', date }),
    file('chinese.zh-hant', { catalog: 'cli', date }),
  ])

  it('uses the requested language when it exists', () => {
    expect(localizeResource(both!, 'zh-hant').title).toBe('both.zh-hant')
    expect(localizeResource(both!, 'en').title).toBe('both')
  })

  it('falls back to the other language as a whole', () => {
    expect(localizeResource(english!, 'zh-hant')).toMatchObject({
      contentLocale: 'en',
      title: 'english',
      body: 'body of english',
    })
    expect(localizeResource(chinese!, 'en').contentLocale).toBe('zh-hant')
  })
})

it('sorts by order first and alphabetically when it is not set', () => {
  const sorted = mergeResources([
    file('ripgrep', { catalog: 'cli', date }),
    file('zoxide', { catalog: 'cli', date, order: 2 }),
    file('bat', { catalog: 'cli', date }),
    file('fzf', { catalog: 'cli', date, order: 1 }),
  ])
    .map((resource) => localizeResource(resource, 'en'))
    .toSorted(byOrder)
  expect(sorted.map(({ id }) => id)).toEqual(['fzf', 'zoxide', 'bat', 'ripgrep'])
})
