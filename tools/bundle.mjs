import { readFile } from 'node:fs/promises'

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
const worker = await bundle('worker.js')
const licenses = await Promise.all(
  ['LICENSE', 'UNICODE-LICENSE.txt'].map((name) => readFile('notices/' + name, 'utf8')),
)
const page = html
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script type="module" src=".\/app.js"><\/script>/, () =>
    [
      '<script id="worker" type="text/plain">' + worker + '</script>',
      '<script>' + app + '</script>',
      '<!-- Blood runtime and Unicode notices\n' + licenses.join('\n') + '-->',
    ].join('\n'),
  )
if (!page.includes('id="worker"') || !page.includes('<style>'))
  throw Error('Check the template asset references.')
await Bun.write('docs/index.html', page)
