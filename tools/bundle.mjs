import { readFile, readdir, mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

async function bundle(entry) {
  const build = await Bun.build({
    entrypoints: ['src/' + entry],
    format: 'iife',
    target: 'browser',
  })
  if (!build.success) throw new AggregateError(build.logs, 'Could not bundle ' + entry)
  return (await build.outputs[0].text()).replace(/<\/script/gi, '<\\/script')
}

const html = await readFile('src/index.html', 'utf8')
const css = await readFile('src/tour.css', 'utf8')
const app = await bundle('app.js')
const library = await Promise.all(
  (await readdir('compiler/lib')).sort().map((file) => readFile('compiler/lib/' + file, 'utf8')),
)
const wasm = gzipSync(await readFile(process.argv[2] || 'blood.wasm'), { level: 9 })
const digest = createHash('sha256').update(wasm).digest('hex')
// Keep the compressed bytes intact on hosts that infer Content-Encoding from .gz.
const filename = 'blood-' + digest.slice(0, 16) + '.bin'
await mkdir('.build/site', { recursive: true })
await Bun.write('.build/site/' + filename, wasm)

async function makeWorker(compilerPath) {
  await Bun.write(
    '.build/guest.js',
    'export const {library, compilerPath, digest, size} = ' +
      JSON.stringify({ library, compilerPath, digest, size: wasm.length }),
  )
  return bundle('worker.js')
}
const licenses = await Promise.all(
  ['LICENSE', 'UNICODE-LICENSE.txt'].map((name) => readFile('notices/' + name, 'utf8')),
)
function page(worker) {
  return html
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
    .replace(/<script type="module" src=".\/app.js"><\/script>/, () =>
      [
        '<script id="worker" type="text/plain">' + worker + '</script>',
        '<script>' + app + '</script>',
        '<!-- Blood runtime and Unicode notices\n' + licenses.join('\n') + '-->',
      ].join('\n'),
    )
}
await Bun.write('.build/site/index.html', page(await makeWorker(filename)))
const offline = await makeWorker('data:application/gzip;base64,' + wasm.toString('base64'))
await Bun.write('.build/site/offline.html', page(offline))
