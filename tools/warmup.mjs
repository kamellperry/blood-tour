import assert from 'node:assert/strict'

export async function checkWarmup(browser) {
  const requests = []
  const server = Bun.serve({
    hostname: '127.0.0.1',
    idleTimeout: 0,
    port: 0,
    fetch(req) {
      const path = new URL(req.url).pathname
      if (path === '/') return new Response(Bun.file('.build/site/index.html'))
      if (!/^\/blood-[a-f0-9]+\.bin$/.test(path)) return new Response(null, { status: 404 })
      const file = Bun.file('.build/site' + path)
      const range = req.headers.get('range')
      requests.push(range)
      if (requests.length === 1) {
        // Simulate leaving the page mid-download.
        return new Response(
          new ReadableStream({
            async start(controller) {
              controller.enqueue(new Uint8Array(await file.slice(0, 2 * 1024 * 1024).arrayBuffer()))
            },
          }),
        )
      }
      const offset = Number(range?.match(/^bytes=(\d+)-$/)?.[1] || 0)
      return offset
        ? new Response(file.slice(offset), {
            status: 206,
            headers: { 'Content-Range': `bytes ${offset}-${file.size - 1}/${file.size}` },
          })
        : new Response(file)
    },
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  async function run(source, expected) {
    if (source) await page.fill('textarea', source)
    await page.click('[data-mode=run]')
    await page.waitForFunction(
      (t) => document.querySelector('.output pre').innerText === t,
      expected,
    )
  }
  try {
    await page.goto(server.url + '#installation')
    await page.locator('.snippet').first().waitFor()
    assert.deepEqual(requests, [])
    await page.goto(server.url + '#hello-blood')
    await page.evaluate(async () => {
      for (let i = 0; i < 100; i++) {
        const [key] = await caches.keys()
        if (key && (await (await caches.open(key)).keys()).length) return
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      throw Error('Opening the lesson did not start saving compiler data')
    })
    assert.deepEqual(requests, [null])
    await run(null, 'Hello, world!')
    await page.goto(server.url + '#playground')
    await page.waitForSelector('#download')
    await page.reload()
    await run('namespace tour\npub fn main() -> u8 { 6 * 7 }', '42')
    assert.equal(requests.length, 2)
    assert.match(requests[1], /^bytes=[1-9]\d*-$/)
    await page.reload()
    await run('namespace tour\npub fn main() -> u8 { 7 * 7 }', '49')
    assert.equal(requests.length, 2)
    console.log('Interrupted compiler download resumed and reused after reload', requests)
    await page.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0])
      const [key] = await cache.keys()
      const bytes = new Uint8Array(await (await cache.match(key)).arrayBuffer())
      bytes[0] ^= 1
      await cache.put(key, new Response(bytes))
    })
    await page.reload()
    await run('namespace tour\npub fn main() -> u8 { 8 * 7 }', '56')
    assert.equal(requests.length, 3)
    assert.equal(requests[2], null)

    requests.length = 0
    const stalled = await browser.newPage()
    try {
      await stalled.goto(server.url + '#playground')
      await stalled.fill('textarea', 'namespace tour\npub fn main() -> u8 { 6 * 9 }')
      await stalled.click('[data-mode=run]')
      await stalled.waitForFunction(
        () => document.querySelector('.output pre').innerText === '54',
        null,
        { timeout: 25000 },
      )
      assert.deepEqual(requests, [null, 'bytes=2097152-'])
      console.log('Stalled compiler download resumed without a reload', requests)
    } finally {
      await stalled.close()
    }
  } finally {
    await page.close()
    server.stop(true)
  }
}
