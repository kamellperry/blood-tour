import { digest, size } from '../.build/guest.js'

const block = 512 * 1024

async function storedPrefix(cache, url, bytes) {
  let offset = 0
  while (offset < size) {
    const saved = await cache.match(url + '?offset=' + offset)
    if (!saved) break
    const part = new Uint8Array(await saved.arrayBuffer())
    if (part.length !== Math.min(block, size - offset)) break
    bytes.set(part, offset)
    offset += part.length
  }
  return offset
}

async function receive(url, bytes, offset, cache, report) {
  const controller = new AbortController()
  let timer
  function resetTimeout() {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), 12000)
  }
  resetTimeout()
  try {
    const response = await fetch(url, {
      headers: offset ? { Range: 'bytes=' + offset + '-' } : {},
      signal: controller.signal,
    })
    if (response.status === 200) offset = 0
    else if (
      response.status !== 206 ||
      response.headers.get('content-range') !== `bytes ${offset}-${size - 1}/${size}`
    ) {
      throw Error('The compiler download was incomplete.')
    }
    let saved = offset
    let nextReport = 0
    const reader = response.body.getReader()
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      resetTimeout()
      bytes.set(value, offset)
      offset += value.length
      if (performance.now() >= nextReport) {
        nextReport = performance.now() + 250
        report('Downloading the Blood compiler… ' + Math.floor((offset * 100) / size) + '%')
      }
      while (cache && saved < offset && (offset - saved >= block || offset === size)) {
        const end = Math.min(saved + block, size)
        try {
          await cache.put(url + '?offset=' + saved, new Response(bytes.subarray(saved, end)))
        } catch {
          cache = null
        }
        saved = end
      }
    }
    if (offset !== size) throw Error('The compiler download was incomplete.')
  } finally {
    clearTimeout(timer)
    controller.abort()
  }
}

export async function download(url, report) {
  const cacheName = 'blood-tour-compiler-v1:' + new URL('.', url).href
  const bytes = new Uint8Array(size)
  let cache
  try {
    cache = await caches.open(cacheName)
  } catch {
    // Storage can be disabled even when the network is available.
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const offset = cache ? await storedPrefix(cache, url, bytes).catch(() => 0) : 0
    try {
      if (offset < size) {
        report(
          offset
            ? 'Resuming the Blood compiler download…'
            : 'Downloading the Blood compiler (about 12 MB)…',
        )
        await receive(url, bytes, offset, cache, report)
      }
      if (crypto.subtle) {
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
        if (Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') !== digest) {
          if (cache) await discard(cache, (key) => key.startsWith(url + '?offset='))
          throw Error('Invalid compiler download.')
        }
      }
      if (cache) void discard(cache, (key) => !key.startsWith(url + '?offset='))
      return new Response(bytes)
    } catch {
      if (!self.navigator.onLine) break
      if (!attempt) report('Retrying the compiler download…')
    }
  }
  throw Error('Couldn’t download the compiler. Check your connection and try again.')
}

async function discard(cache, matches) {
  try {
    const keys = await cache.keys()
    const expired = keys.filter((key) => matches(key.url))
    await Promise.all(expired.map((key) => cache.delete(key)))
  } catch {
    // Cache maintenance is optional.
  }
}
