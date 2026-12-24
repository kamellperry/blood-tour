// Exercise the actual site under the Pages subpath and as a linked pair of local files.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { examples } from '../../src/std/examples.js'
import runnable from '../../src/std/browser.json'

const browser = await chromium.launch({ channel: 'chrome' })
const issues = []
const network = []
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const path = new URL(request.url).pathname
    const target = path.endsWith('/') ? path + 'index.html' : path
    if (!/^\/blood-tour\/(?:(?:std\/)?(?:index|offline)\.html|blood-[a-f0-9]+\.bin)$/.test(target))
      return new Response('Not found', { status: 404 })
    const file = Bun.file('.build/site/' + target.slice('/blood-tour/'.length))
    return new Response(file)
  },
})

const base = process.env.STD_SITE || server.url.origin + '/blood-tour/'
const local = pathToFileURL(process.env.BOOK || '.build/site/offline.html').href
const words = async (page, path) => (await page.innerText(path)).trim()
async function open(url, width = 1350) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (s) => (window.copied = s) },
    })
  })
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('request', (req) => {
    if (req.url().startsWith('http')) network.push(req.url())
  })
  page.on('response', (res) => {
    if (res.status() >= 400) issues.push(res.url() + ' ' + res.status())
  })
  await page.goto(url)
  return page
}
async function go(page, id) {
  await page.evaluate(
    (id) =>
      new Promise((resolve) => {
        if (location.hash === '#' + id) {
          resolve()
          return
        }
        window.addEventListener('hashchange', () => resolve(), { once: true })
        location.hash = id
      }),
    id,
  )
}
async function run(page, expected = 'pass') {
  await page.click('#run-example')
  await page.waitForSelector('#run-example:enabled', { timeout: 100000 })
  const state = page.locator('.test-state')
  assert.equal(
    await state.getAttribute('class'),
    'test-state ' + expected,
    page.url() + ' ' + (await state.innerText()),
  )
  if (expected === 'pass') assert.match(await state.innerText(), /✓/)
}
async function fit(page) {
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
  assert.equal(size[0], size[1], page.url() + ' overflows at ' + size[1])
}
async function toReference(page) {
  if (!(await page.isVisible('.library-link'))) await page.click('#menu')
  await page.click('.library-link')
  await page.waitForSelector('.tasks')
  assert.equal(await words(page, 'h1'), 'Standard Library')
}
async function checkReader() {
  const page = await open(base)
  await toReference(page)
  assert.equal(page.url(), base + 'std/')
  await fit(page)
  await page.click('.tasks a[href="#std.Vec.push"]')
  await page.waitForSelector('#run-example')
  assert.match(await page.getAttribute('.entry-tools a', 'href'), /std\/vec\.blood#L237$/)
  await page.click('#copy-link')
  assert.equal(await page.evaluate(() => window.copied), base + 'std/#std.Vec.push')
  await page.click('details.fold summary')
  assert.match(await words(page, '.signature-table'), /\?Discard/)
  await run(page)
  await page.click('#edit-example')
  const source = await page.inputValue('#scratch')
  assert.equal(source, examples.get('std.Vec.push').source)
  await page.fill('#scratch', source.replace('== 45', '== 44'))
  await run(page, 'failure')
  await page.click('#reset-example')
  assert.equal(await page.inputValue('#scratch'), source)
  await run(page)
  await page.keyboard.press('/')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'query')
  await page.fill('#query', 'read a file')
  await page.press('#query', 'ArrowDown')
  assert.equal(await page.getAttribute('#query', 'aria-activedescendant'), 'match-0')
  await page.press('#query', 'Enter')
  await page.waitForSelector('.identifier:text("sys.Fs.read_text")')
  assert.equal(page.url(), base + 'std/#std.sys.Fs.read_text')
  await run(page)
  const download = page.waitForEvent('download')
  await page.click('#download-example')
  const saved = await download
  assert.equal(saved.suggestedFilename(), 'example.blood')
  assert.equal(
    await Bun.file(await saved.path()).text(),
    examples.get('std.sys.Fs.read_text').source,
  )
  await page.goBack()
  await page.waitForSelector('#matches')
  assert.equal(await page.inputValue('#query'), 'read a file')
  await page.fill('#query', '')
  await page.waitForSelector('.identifier:text("Vec.push")')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'query')
  await page.fill('#query', '<img src=x onerror=alert(1)>')
  assert.equal(await page.locator('#content img').count(), 0)
  await page.press('#query', 'Escape')
  await page.waitForSelector('.identifier:text("Vec.push")')
  await page.click('.theme')
  const theme = await page.getAttribute('html', 'data-theme')
  await page.reload()
  assert.equal(await page.getAttribute('html', 'data-theme'), theme)
  assert.equal(await words(page, 'h1'), 'Vec.push')
  await page.click('a[href="#documentation"]')
  await page.waitForSelector('h1:text("Documentation comments")')
  assert.match(await words(page, '#example-source'), /\/\/\/ `{3}blood/)
  await run(page)
  await go(page, 'std.json.decode')
  assert.equal(await page.locator('#run-example').count(), 0)
  assert.match(await words(page, '.native'), /blood test/)
  await go(page, 'std.Vec.read_at')
  assert.match(await words(page, '.native'), /blood check/)
  await go(page, 'std.Vec')
  await page.click('#jump-children')
  await page.fill('#children input[type=search]', 'push_byte')
  assert.ok(await page.locator('.entries a[href="#std.Vec.push_byte"]').count())
  await page.click('.entries a[href="#std.Vec.push_byte"]')
  await page.waitForSelector('.identifier:text("Vec.push_byte")')
  await page.click('#overview a[href="#all"]')
  await page.waitForSelector('h1:text("All items")')
  assert.equal(await page.locator('.entries a').count(), 60)
  await page.click('#children .more')
  assert.equal(await page.locator('.entries a').count(), 120)
  await page.fill('#children input[type=search]', 'std.sys.Fs.read_text')
  assert.equal(
    await page.locator('.entries a').first().getAttribute('href'),
    '#std.sys.Fs.read_text',
  )
  assert.ok((await page.locator('.entries a').count()) < 60)
  await page.click('.back')
  await page.waitForSelector('.library-link')
  assert.equal(await page.getAttribute('html', 'data-theme'), theme)
  await page.close()
  console.log(
    'Book link, compiler, edit, retry, file download, shortcuts, themes, browser history, deep links and filters passed',
  )
}
async function checkMobile() {
  const page = await open(base, 390)
  await toReference(page)
  await page.click('#browse')
  await page.click('#library-nav a[href="#topic/files"]')
  await page.click('.entries a[href="#std.sys.Fs.read_text"]')
  await page.waitForSelector('#run-example')
  assert.equal(await page.getAttribute('#browse', 'aria-expanded'), 'false')
  await page.click('#browse')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'browse')
  for (const width of [320, 390, 768, 864, 1024]) {
    await page.setViewportSize({ width, height: 844 })
    for (const id of [
      'std',
      'std.Vec',
      'std.sys.Fs.read_text',
      'std.json.decode',
      'std.u8.to_i32',
      'documentation',
      'all',
      'examples',
      'modules',
      'topic/files',
      'about',
    ]) {
      await go(page, id)
      await fit(page)
    }
  }
  await page.close()
  console.log('Mobile navigation and page widths from 320 to 1024 px passed')
}
async function checkOffline() {
  network.length = 0
  const page = await open(local)
  await toReference(page)
  assert.ok(page.url().startsWith('file:'))
  await page.click('.tasks a[href="#std.u8.to_i32"]')
  await run(page)
  await page.click('.back')
  await page.waitForSelector('.library-link')
  assert.equal(page.url().split('#')[0], local)
  assert.deepEqual(network, [])
  await page.close()
  console.log('Offline book → reference → book, including a compiled test, used no HTTP requests')
}
async function checkExamples() {
  const page = await open(base + 'std/')
  let n = 0
  for (const id of runnable) {
    await go(page, id)
    assert.equal(await page.inputValue('#scratch'), examples.get(id).source)
    await run(page)
    n++
    if (n % 50 === 0) console.log(n, 'browser tests passed')
  }
  console.log(n, 'examples passed on the built page')
  await page.close()
}
try {
  await checkReader()
  await checkMobile()
  await checkOffline()
  if (process.argv.includes('--all')) await checkExamples()
  assert.deepEqual(issues, [])
} finally {
  if (issues.length) console.error(issues)
  server.stop(true)
  await browser.close()
}
