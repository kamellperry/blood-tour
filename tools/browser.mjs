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

  assert.equal(await run(), 'hello from tour')
  const changed = lessons[0].code.replace('hello from tour', 'Blood says ${7u64 * 6}')
  assert.equal(await run(changed), 'Blood says 42')
  await page.context().setOffline(true)
  assert.match(await run(changed.replace('-> str', '-> u64')), /type|u64|str/i)
  assert.match(await run(lessons[16].code.replace('move copy', 'move title')), /mov|consum/i)
  assert.equal(await run(lessons[2].code.replace('= 12', '= 31')), '36 records')
  assert.match(await run(lessons[10].code, 'test'), /✓/)
  assert.match(await run(lessons[10].code.replace('* 60', '* 61'), 'test'), /assert/i)
  assert.equal(await run(changed), 'Blood says 42')
  if (!url) assert.deepEqual(requests, [])
  else assert.ok(requests.every(([method]) => method === 'GET'))
} finally {
  await browser.close()
}
