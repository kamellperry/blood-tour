import { test, expect } from 'bun:test'
import { home, pages, playground, bySlug } from '../src/guide.js'
import { lessons } from '../src/lessons.js'

test('each runnable lesson has one place in the book', () => {
  const slugs = pages.filter((p) => p.code).map((p) => p.slug)
  expect(slugs.sort()).toEqual(lessons.map((p) => p.slug).sort())
})

test('bookmarks and cross-references resolve to a page or playground', () => {
  for (const page of [home, playground, ...pages, ...methodPages]) {
    expect(bySlug.get(page.slug)).toBe(page)
    for (const [, slug] of JSON.stringify(page).matchAll(/\]\(#([^)]+)\)/g)) {
      expect(bySlug.has(slug) || slug === 'playground/blank', slug).toBe(true)
    }
  }
})

import { search } from '../src/search.js'
import { methodPages } from '../src/reference.js'
import signatures from '../src/vec-signatures.json'
import previous from '../src/previous.json'

test('editors and named code listings stay at their place in the reading order', () => {
  for (const p of pages) {
    const markers = p.sections.flat().filter((b) => b.editor)
    expect(markers.length, p.slug).toBe(p.code ? 1 : 0)
  }
  for (const p of previous) expect(bySlug.has(p.slug), p.slug).toBe(true)
})

test('reference pages cover all the exported vector functions', () => {
  expect(methodPages.map((p) => p.method.name).sort()).toEqual(Object.keys(signatures).sort())
  for (const p of methodPages) {
    expect(bySlug.get(p.slug)).toBe(p)
    expect(search('std.' + p.title)[0].slug).toBe(p.slug)
  }
})

test('readers can search using a task or a language feature', () => {
  for (const [q, slug] of [
    ['export a function', 'namespaces'],
    ['add a second file', 'multiple-files'],
    ['append to a vector', 'growing-a-vector'],
    ['append', 'vec-methods/push'],
    ['?', 'where-to-handle-failure'],
    ['error handling', 'where-to-handle-failure'],
    ['parse int', 'choose-who-sets-the-default'],
    ['exception', 'where-to-handle-failure'],
    ['concat strings', 'strings-and-interpolation'],
    ['how do I export a function?', 'namespaces'],
    ['export a function xyzzy', 'namespaces'],
    ['how do I append something to a vector?', 'growing-a-vector'],
    ['?Discard', 'vec-signatures'],
    ['how to write tests', 'writing-your-first-test'],
    ['Vec.push', 'vec-methods/push'],
    ['string slice', 'borrow-for-a-preview'],
    ['get keyboard input', 'keyboard'],
    ['ownership', 'ownership'],
    ['read a file', 'files'],
    ['utf8', 'name-the-unit-you-count'],
  ])
    expect(search(q)[0]?.slug, q).toBe(slug)
})
