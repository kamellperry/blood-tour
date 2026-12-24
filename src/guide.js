import { gettingStarted, functions } from './book.js'
import { basics } from './basics.js'
import { data } from './data.js'
import { ownership } from './ownership.js'
import { effects } from './effects.js'
import { terminal } from './terminal.js'
import { screen } from './screen.js'
import { abstractions, concurrency } from './advanced.js'
import { idioms } from './practice.js'
import { packages, setup } from './setup.js'
import { reference, methodPages } from './reference.js'

export const home = {
  title: 'The Blood Book',
  slug: 'start',
  intro:
    'Learn Blood by building a countdown timer. Start with a single line of output, write a test that catches a mistake, then turn your program into a command you can use in a terminal.',
}

export const playground = {
  slug: 'playground',
  title: 'Playground',
  keywords: 'write code run online compiler sandbox try editor',
  code: gettingStarted[0].code,
}

function chapter(title, description, pages) {
  return { title, description, pages }
}

export const chapters = [
  chapter(
    'Getting started',
    'Run your first program, install Blood and find the entry point in a new package.',
    gettingStarted,
  ),
  chapter(
    'Functions, tests, and files',
    'Format a duration, test it and call a function from another file or namespace.',
    functions,
  ),
  chapter(
    'Programming basics',
    'Work with numbers and strings, choose a branch and count down to zero.',
    basics,
  ),
  chapter(
    'Data and patterns',
    'Represent a paused timer, append to a vector, handle a missing value and store a grid.',
    data,
  ),
  chapter(
    'Ownership',
    'Understand who keeps a value, when you can change it and how to borrow part of a string.',
    ownership,
  ),
  chapter(
    'Failures and services',
    'Parse input, report errors and test a file operation without touching the disk.',
    effects,
  ),
  chapter(
    'A command-line timer',
    'Accept arguments and keep time. Then read files and pipes in two small commands.',
    terminal,
  ),
  chapter(
    'Terminal programs',
    'Draw a grid, update the screen, read a key and replay a random sequence.',
    screen,
  ),
  chapter(
    'Generics and closures',
    'Use one function with different types, define a trait and pass a decision to a filter.',
    abstractions,
  ),
  chapter(
    'Concurrency',
    'Start independent work and decide which results to wait for.',
    concurrency,
  ),
  chapter(
    'Effective Blood',
    'Choose names, check assumptions and test a rule. Put it together in a seat map.',
    idioms,
  ),
  chapter(
    'Project tools',
    'Share a library across packages, set up an editor or work with a coding agent.',
    [...packages, ...setup],
  ),
  chapter(
    'Reference',
    'Look up syntax, vector methods, compiler commands and the limits of the browser.',
    reference,
  ),
]

export const pages = chapters.flatMap(({ title, pages }, g) =>
  pages.map((page, i) => ({ ...page, chapter: title, number: g + 1 + '.' + (i + 1) })),
)
export const bySlug = new Map(
  [home, playground, ...pages, ...methodPages].map((page) => [page.slug, page]),
)
bySlug.set('practice-in-zed', bySlug.get('practice'))
