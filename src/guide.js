import { lessons } from './lessons.js'
import { setup, concepts, refs } from './book.js'

export const home = {
  title: 'A tour of Blood',
  slug: 'start',
  intro:
    'Blood is a systems programming language that compiles to native code and WebAssembly. You can tell from a function’s signature what it borrows, what services it uses, and how it can fail.',
}

export const playground = {
  slug: 'playground',
  title: 'Playground',
  code: lessons.find((lesson) => lesson.slug === 'hello-blood').code,
}

const examples = new Map(lessons.map((lesson) => [lesson.slug, lesson]))
function chapter(title, description, ...items) {
  return {
    title,
    description,
    pages: items.map((item) => (typeof item === 'string' ? examples.get(item) : item)),
  }
}

export const chapters = [
  chapter(
    'Getting started',
    'Run your first program in the browser or set up a local project.',
    setup.install,
    'hello-blood',
    setup.editors,
    setup.agents,
  ),
  chapter(
    'Programming basics',
    'Calculate a receipt, write a function, and decide whether a track fits.',
    'variables-and-numbers',
    'strings-and-interpolation',
    'starter-editor',
    'functions-and-results',
    'choices-with-if',
    'counting-with-ranges',
    'repeating-with-while',
    'writing-your-first-test',
  ),
  chapter(
    'Data and patterns',
    'Describe an album, model a player’s states, and match each one.',
    'albums-and-structs',
    'methods-and-receivers',
    'one-state-at-a-time',
    'growing-a-vector',
    'looking-up-an-item',
    'look-up-a-value-by-name',
  ),
  chapter(
    'Ownership',
    'Decide when to lend a queue, hand over a string, or make a copy.',
    concepts.ownership,
    'borrowing-a-queue',
    'moving-a-string',
    'borrow-for-a-preview',
  ),
  chapter(
    'Failures and services',
    'Handle bad input and test a playlist without touching the disk.',
    concepts.effects,
    'where-to-handle-failure',
    'choose-who-sets-the-default',
    'an-in-memory-filesystem',
  ),
  chapter(
    'Generics and closures',
    'Reuse a function across types and pass a filter to a collection.',
    'one-function-two-element-types',
    'an-inline-filter',
  ),
  chapter(
    'Concurrency',
    'Join two tasks and see where the order of operations matters.',
    'two-tasks-one-result',
    concepts.tasks,
  ),
  chapter(
    'Effective Blood',
    'Design an API, handle missing values, and test a rule across many inputs.',
    'read-the-call-aloud',
    'protect-a-rule-with-a-constructor',
    'handle-absence-first',
    'separate-a-message-from-its-destination',
    'name-the-unit-you-count',
    'test-the-promise',
    concepts.practice,
  ),
  chapter(
    'Reference',
    'Look up syntax, compiler commands, and the limits of the browser.',
    ...refs,
  ),
]
export const pages = chapters.flatMap((group, g) =>
  group.pages.map((page, i) => ({
    ...page,
    chapter: group.title,
    number: g + 1 + '.' + (i + 1),
  })),
)
export const bySlug = new Map([home, playground, ...pages].map((page) => [page.slug, page]))
bySlug.set('your-first-project', bySlug.get('editors'))
bySlug.set('practice-in-zed', bySlug.get('practice'))
