import { test, expect } from 'bun:test'
import { home, pages, playground, bySlug } from '../src/guide.js'
import { lessons } from '../src/lessons.js'

test('each runnable lesson has one place in the book', () => {
  const slugs = pages.filter((p) => p.code).map((p) => p.slug)
  expect(slugs.sort()).toEqual(lessons.map((p) => p.slug).sort())
})

test('bookmarks and cross-references resolve to a page or playground', () => {
  for (const page of [home, playground, ...pages]) {
    expect(bySlug.get(page.slug)).toBe(page)
    for (const [, slug] of JSON.stringify(page).matchAll(/\]\(#([^)]+)\)/g)) {
      expect(bySlug.has(slug) || slug === 'playground/blank', slug).toBe(true)
    }
  }
})
