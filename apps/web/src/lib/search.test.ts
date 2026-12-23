import { expect, it } from 'vitest'
import { isRelevant, parseExcerpt } from './search'

it('splits an excerpt into plain and matching text without keeping markup', () => {
  expect(parseExcerpt('use <mark>rg</mark> &lt;pattern&gt; &amp;lt;')).toEqual([
    { text: 'use ', isMatch: false },
    { text: 'rg', isMatch: true },
    { text: ' <pattern> &lt;', isMatch: false },
  ])
})

it('discards results that only match a single letter of a longer query', () => {
  expect(isRelevant('zzzzqq', [{ text: 'z', isMatch: true }])).toBe(false)
  expect(isRelevant('z', [{ text: 'z', isMatch: true }])).toBe(true)
  expect(isRelevant('ripgrep', [{ text: 'ripgrep', isMatch: true }])).toBe(true)
  expect(isRelevant('搜尋', [{ text: '搜', isMatch: true }])).toBe(true)
})
