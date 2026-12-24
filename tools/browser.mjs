import { checkWarmup } from './warmup.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { lessons } from '../src/lessons.js'
import { bySlug } from '../src/guide.js'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(70000)
  const requests = []
  page.on('request', (request) => {
    if (request.url().startsWith('http')) requests.push([request.method(), request.url()])
  })
  const url = process.argv[2]
  if (!url) {
    const cold = await browser.newPage({ reducedMotion: 'reduce' })
    await cold.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: (s) => (window.copied = s) },
      })
    })
    await cold.route('https://tour.test/**', (route) =>
      route.request().resourceType() === 'document'
        ? route.fulfill({ path: '.build/site/index.html', contentType: 'text/html' })
        : route.abort(),
    )
    await cold.addInitScript(() => {
      localStorage.setItem('blood-tour:hello-blood', 'namespace reader\n// old edit')
    })
    await cold.goto('https://tour.test/#playground')
    await cold.selectOption('select', 'playground/archive/hello-blood')
    await cold.waitForFunction(() =>
      document.querySelector('textarea').value.endsWith('// old edit'),
    )
    await cold.goto('https://tour.test/#hello-blood')
    await cold.waitForSelector('.fork')
    assert.equal(await cold.inputValue('textarea'), lessons[0].code)
    assert.equal(
      await cold.evaluate(() => localStorage.getItem('blood-tour:hello-blood')),
      'namespace reader\n// old edit',
    )
    await cold.goto('https://tour.test/#playground')
    await cold.locator('#download').waitFor()
    await cold.click('[data-mode=run]')
    await cold.waitForSelector('[data-mode=run]:enabled')
    assert.equal(await cold.innerText('.output pre'), 'Hello, world!')
    const probe = 'namespace tour\nlet text = \"<em> \\\"& \\n\" // test'
    await cold.fill('textarea', probe)
    assert.equal(await cold.textContent('.edit pre'), probe)
    await cold.goto('https://tour.test/#installation')
    const command = cold.locator('.snippet pre').first()
    assert.equal(await command.textContent(), 'blood --version')
    assert.ok(
      await command.evaluate(
        (el) => new Set([...el.children].map((s) => getComputedStyle(s).color)).size > 1,
      ),
    )
    const copy = cold.getByRole('button', { name: 'Copy code' }).first()
    const opacity = () => copy.evaluate((el) => getComputedStyle(el).opacity)
    await cold.mouse.move(0, 0)
    assert.equal(await opacity(), '0')
    const before = await command.boundingBox()
    await command.hover()
    assert.equal(await opacity(), '1')
    assert.deepEqual(await command.boundingBox(), before)
    await cold.mouse.move(0, 0)
    await cold.locator('article p a').first().focus()
    await cold.keyboard.press('Tab')
    assert.equal(await opacity(), '1')
    await cold.keyboard.press('Enter')
    assert.equal(await cold.evaluate(() => window.copied), 'blood --version')
    await cold.close()
    await checkWarmup(browser)
  }

  if (!url) await page.context().setOffline(true)
  await page.goto(url || pathToFileURL('.build/site/offline.html').href)

  async function run(source, mode = 'run') {
    if (source) await page.locator('textarea').fill(source)
    await page.click('[data-mode=' + mode + ']')
    await page.waitForSelector('[data-mode=' + mode + ']:enabled')
    const result = await page.locator('.output pre').innerText()
    console.log(mode, result)
    return result
  }

  await page.getByRole('link', { name: /Write your first program/ }).click()
  assert.equal(await run(), 'Hello, world!')
  const changed = lessons[0].code.replace('Hello, world!', 'Blood says ${7u64 * 6}')
  assert.equal(await run(changed), 'Blood says 42')
  await page.locator('aside .play-link').click()
  const source = page.locator('textarea')
  await page.locator('#download').waitFor()
  assert.equal(await run(), 'Hello, world!')
  const own = 'namespace tour\npub fn main() -> u8 { 9 * 7 }'
  assert.equal(await run(own), '63')
  await page.locator('select').selectOption('playground/tests')
  await page.locator('[data-mode=test]').waitFor()
  assert.match(await run(null, 'test'), /✓ double a number/)
  await page.locator('select').selectOption('playground/blank')
  await page.waitForFunction(() => document.querySelector('textarea').value === '')
  await source.fill('namespace tour')
  await page.locator('select').selectOption('playground')
  await page.waitForFunction((s) => document.querySelector('textarea').value === s, own)
  if (!url) await page.reload()
  assert.equal(await source.inputValue(), own)
  await page.getByRole('link', { name: 'Hello, world!', exact: true }).click()
  await page.locator('.fork').click()
  await page.locator('#download').waitFor()
  assert.equal(await source.inputValue(), changed)
  await source.fill(own)
  await page.getByText('Back to Hello, world!').click()
  await page.locator('.fork').waitFor()
  assert.equal(await source.inputValue(), changed)
  await source.fill(changed + '\n// updated in lesson')
  await page.getByText('Open saved copy').click()
  await page.locator('#download').waitFor()
  assert.equal(await source.inputValue(), own)
  await page.locator('#reset').click()
  assert.equal(await source.inputValue(), lessons[0].code)
  await page.getByText('Undo reset').click()
  assert.equal(await source.inputValue(), own)
  await page.locator('aside .play-link').click()
  await page.waitForURL('**#playground')
  assert.equal(await source.inputValue(), own)
  const wait = page.waitForEvent('download')
  await page.locator('#download').click()
  const file = await wait
  assert.equal(file.suggestedFilename(), 'main.blood')
  assert.equal(await Bun.file(await file.path()).text(), own)
  console.log('Playground drafts, tests, lesson isolation and source export passed')
  await page.context().setOffline(true)
  const example = (slug) => lessons.find((p) => p.slug === slug).code
  assert.match(
    await run(example('functions-and-results').replace('-> str', '-> u64')),
    /type|u64|str/i,
  )
  assert.match(
    await run(example('moving-a-string').replace('move copy', 'move header')),
    /mov|consum/i,
  )
  assert.equal(
    await run(example('variables-and-numbers').replace('= 10', '= 31')),
    'Start 31, left 30',
  )
  assert.match(await run(example('test-the-promise'), 'test'), /✓/)
  assert.match(
    await run(example('test-the-promise').replace('full + 1', 'full'), 'test'),
    /assert/i,
  )
  assert.equal(await run(changed), 'Blood says 42')

  async function waitForPage(slug) {
    await page.waitForURL('**#' + slug)
    await page
      .getByRole('heading', { name: bySlug.get(slug).title, exact: true, level: 1 })
      .waitFor()
  }
  async function search(query, slug) {
    await page.keyboard.press('Control+k')
    await page.fill('dialog input', query)
    await page.keyboard.press('Enter')
    await waitForPage(slug)
  }
  await search('export a function', 'namespaces')
  assert.match(await page.innerText('article'), /pub fn duration/)
  await page.click('#complete')
  await page.waitForSelector('nav [aria-current] i')
  await page.click('a[rel=prev]')
  await waitForPage('multiple-files')
  assert.deepEqual(await page.locator('figcaption').allInnerTexts(), [
    'display.blood',
    'main.blood',
  ])
  await page.click('a[rel=prev]')
  await waitForPage('writing-your-first-test')
  assert.match(await run(null, 'test'), /✓ less than a minute/)
  const [test, fix] = await page.locator('article .snippet pre').allTextContents()
  const failure = (await source.inputValue()) + '\n' + test
  assert.match(await run(failure, 'test'), /two full minutes/)
  assert.ok(await page.locator('.bad').isVisible())
  assert.match(
    await run(failure.replace(/priv fn duration[^]*?\n}/, fix), 'test'),
    /✓ two full minutes/,
  )
  assert.equal(await run(), '2m 5s')
  const changedLesson = await source.inputValue()
  const fork = page.locator('a.fork')
  await fork.evaluate((link) => link.scrollIntoView({ block: 'center' }))
  const position = await page.evaluate(() => window.scrollY)
  assert.ok(position > 0)
  await fork.click()
  await page.waitForSelector('#download')
  assert.equal(await source.inputValue(), changedLesson)
  await page.click('#reset')
  assert.equal(await source.inputValue(), example('writing-your-first-test'))
  await page.getByText('Undo reset').click()
  await page.click('main a[href="#writing-your-first-test"]')
  await page.waitForSelector('a.fork')
  assert.equal(await source.inputValue(), changedLesson)
  assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - position) < 2)
  await search('Vec.push', 'vec-methods/push')
  await page.click('main a[href="#playground/vec-methods/push"]')
  await page.waitForSelector('[data-mode=test].primary')
  assert.ok(await page.isHidden('[data-mode=run]'))
  assert.match(await run(null, 'test'), /✓ Vec.push/)
  await page.click('a[href="#vec-methods/push"]')
  await page.click('.folio a')
  await page.locator('.method-filters input').fill('std.Vec.push')
  await page.locator('.method-filters input').press('Enter')
  await waitForPage('vec-methods/push')
  await page.goBack()
  await page.waitForSelector('.method-filters input')
  assert.equal(await page.inputValue('.method-filters input'), 'std.Vec.push')
  console.log(
    'Reader paths through export, failing tests, fixing, saved copies, search, and Vec passed',
  )
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  if (!url) await mobile.context().setOffline(true)
  await mobile.goto((url || pathToFileURL('.build/site/offline.html').href) + '#hello-blood')
  const toggle = mobile.locator('#menu')
  const panel = mobile.locator('.nav-panel')
  await mobile.evaluate(() => window.scrollTo(0, 300))
  const scroll = await mobile.evaluate(() => window.scrollY)
  await toggle.tap()
  await panel.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished))
  })
  const menuState = await panel.evaluate((el) => {
    const bounds = el.getBoundingClientRect()
    return {
      covers:
        bounds.left === 0 &&
        bounds.right === innerWidth &&
        bounds.top <= document.querySelector('header').getBoundingClientRect().bottom + 1 &&
        bounds.bottom >= innerHeight,
      scrollable: el.scrollHeight > el.clientHeight,
      modal: document.querySelector('main').inert,
      active: el.querySelector('nav a.active').hash,
    }
  })
  assert.deepEqual(menuState, {
    covers: true,
    scrollable: true,
    modal: true,
    active: '#hello-blood',
  })
  await mobile.tap('aside .theme')
  assert.equal(await mobile.getAttribute('html', 'data-theme'), 'light')
  await mobile.tap('aside .theme')
  await panel.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await mobile.keyboard.press('Escape')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(await mobile.evaluate(() => document.activeElement.id), 'menu')
  assert.equal(await mobile.evaluate(() => window.scrollY), scroll)
  await mobile.emulateMedia({ reducedMotion: 'reduce' })
  await toggle.tap()
  assert.equal(await panel.evaluate((el) => el.getAnimations().length), 0)
  await mobile.tap('nav a.active')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(await mobile.evaluate(() => window.scrollY), scroll)
  await toggle.tap()
  await mobile.tap('nav a[href="#installation"]')
  await mobile.waitForURL('**#installation')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  const installer = mobile.locator('.snippet').filter({ hasText: 'curl' }).first()
  await installer.waitFor()
  const code = installer.locator('pre')
  const button = installer.locator('.copy')
  const line = await code.boundingBox()
  const control = await button.boundingBox()
  assert.ok(line.x + line.width <= control.x, 'Long commands must scroll clear of Copy')
  await code.evaluate((el) => (el.scrollLeft = el.scrollWidth))
  assert.ok(await code.evaluate((el) => el.scrollLeft > 0))
  assert.deepEqual(await button.boundingBox(), control)
  await mobile.goBack()
  await mobile.waitForSelector('textarea')
  await toggle.tap()
  await mobile.tap('#mobile-search')
  await mobile.waitForSelector('dialog[open]')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  await mobile.tap('#close')
  await mobile.evaluate(() => window.scrollTo(0, 0))
  console.log('Mobile menu, reading position, theme, keyboard, reduced motion and search passed')
  for (const route of ['lesson', 'playground']) {
    if (route === 'playground') {
      await mobile.tap('header .play-link')
      await mobile.locator('#download').waitFor()
    }
    const copy = mobile.getByRole('button', { name: 'Copy code' })
    assert.ok(
      await copy.evaluate(
        (el) =>
          getComputedStyle(el).opacity === '1' && el.offsetWidth >= 44 && el.offsetHeight >= 44,
      ),
    )
    await mobile.tap('textarea')
    const metrics = await mobile.locator('textarea').evaluate((el) => ({
      font: parseFloat(getComputedStyle(el).fontSize),
      height: el.clientHeight,
      fits: document.documentElement.scrollWidth <= innerWidth,
      aligned:
        getComputedStyle(el).font === getComputedStyle(document.querySelector('.edit pre')).font,
    }))
    assert.ok(
      metrics.font >= 16 && metrics.height >= 140 && metrics.fits && metrics.aligned,
      JSON.stringify(metrics),
    )
    console.log('Mobile', route, metrics)
  }
  await mobile.tap('#mobile-search')
  await mobile.fill('dialog input', 'Vec.push')
  await mobile.tap('#results .chosen')
  await mobile.waitForSelector('.method-page')
  assert.equal(await mobile.innerText('main h1'), 'Vec.push')
  assert.equal(await mobile.locator('dialog').isVisible(), false)
  await mobile.tap('.folio a')
  await mobile.waitForSelector('.method-filters')
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (!url) assert.deepEqual(requests, [])
  else assert.ok(requests.every(([method]) => method === 'GET'))
} finally {
  await browser.close()
}
