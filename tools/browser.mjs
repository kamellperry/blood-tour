import { checkWarmup } from './warmup.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { lessons } from '../src/lessons.js'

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
    await cold.goto('https://tour.test/#playground')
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
    await page.waitForSelector('[data-mode=run]:enabled')
    const result = await page.locator('.output pre').innerText()
    console.log(await page.locator('#engine').innerText(), result)
    return result
  }

  await page.getByRole('link', { name: /Write your first program/ }).click()
  assert.equal(await run(), 'Hello, world!')
  const changed = lessons[0].code.replace('hello from tour', 'Blood says ${7u64 * 6}')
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
  await page.getByText('Return to lesson').click()
  await page.locator('.fork').waitFor()
  assert.equal(await source.inputValue(), changed)
  await source.fill(changed + '\n// updated in lesson')
  await page.getByText('Open saved copy').click()
  await page.locator('#download').waitFor()
  assert.equal(await source.inputValue(), own)
  await page.locator('#reset').click()
  assert.equal(await source.inputValue(), changed + '\n// updated in lesson')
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
  assert.match(await run(changed.replace('-> str', '-> u64')), /type|u64|str/i)
  assert.match(await run(lessons[16].code.replace('move copy', 'move title')), /mov|consum/i)
  assert.equal(await run(lessons[2].code.replace('= 12', '= 31')), '36 records')
  assert.match(await run(lessons[10].code, 'test'), /✓/)
  assert.match(await run(lessons[10].code.replace('* 60', '* 61'), 'test'), /assert/i)
  assert.equal(await run(changed), 'Blood says 42')
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  if (!url) await mobile.context().setOffline(true)
  await mobile.goto((url || pathToFileURL('.build/site/offline.html').href) + '#hello-blood')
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
  if (!url) assert.deepEqual(requests, [])
  else assert.ok(requests.every(([method]) => method === 'GET'))
} finally {
  await browser.close()
}
