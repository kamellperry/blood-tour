import { color, esc } from '../highlight.js'
import {
  all,
  comments,
  common,
  count,
  exampleCount,
  inBrowser,
  kinds,
  resolve,
  sourceLink,
  topics,
  types,
  version,
  summary,
} from './model.js'
import { explain } from './signature.js'

const arrow = '<span aria-hidden="true">↗</span>'
const format = (n) => n.toLocaleString('en-US')
const nav = (id, label) => '<a href="#' + esc(id) + '">' + esc(label) + '</a>'
const codeLink = (key, label) => {
  const item = resolve(key)
  return '<a href="#' + item.id + '"><code>' + esc(label || item.label) + '</code></a>'
}

function target(key, from) {
  if (!key) return
  if (key.startsWith('std.')) return resolve(key)
  let parent = from?.parent
  while (parent && parent !== 'std') {
    const local = resolve(parent + '.' + key)
    if (local) return local
    parent = parent.slice(0, parent.lastIndexOf('.'))
  }
  return resolve(key)
}
function inline(s, item) {
  let html = '',
    start = 0
  for (const part of s.matchAll(/\[\[([^\]\n]+)\]\]|`([^`\n]+)`/g)) {
    const token = part[1] || part[2]
    const link = target(token.replace(/<.*>$|\(\)$/g, ''), item)
    html += esc(s.slice(start, part.index))
    html += link && link !== item ? codeLink(link.id, token) : '<code>' + esc(token) + '</code>'
    start = part.index + part[0].length
  }
  return html + esc(s.slice(start))
}
function prose(text, item) {
  if (!text) return ''
  return text
    .split(/\n\s*\n/)
    .map((p) => '<p>' + inline(p, item) + '</p>')
    .join('')
}
function typed(text, item) {
  let out = '',
    start = 0
  for (const m of text.matchAll(/\b(?:std\.)?[A-Za-z_]\w*(?:\.\w+)*\b/g)) {
    const key = m[0]
    if (!/^(std\.|[A-Z]|[uif]\d+$|str$|bool$)/.test(key)) continue
    const link = target(key, item)
    if (!link || link === item) continue
    out += color(text.slice(start, m.index)) + '<a href="#' + link.id + '">' + color(key) + '</a>'
    start = m.index + key.length
  }
  return out + color(text.slice(start))
}

export function home() {
  return `<div class="eyebrow">Blood ${version}</div>
    <h1>Standard Library</h1>
    <p class="lead">Search for a name like ${codeLink('Vec.push')} or a task like <a href="#search/read%20a%20file">read a file</a>. Open a function to read its signature, follow the types it uses and try an example where available.</p>
    <h2>Common tasks</h2>
    <div class="tasks">${common.map(([task, key]) => `<a href="#${resolve(key).id}"><span>${esc(task)}</span><code>${esc(key)}</code></a>`).join('')}</div>
    <h2>Types</h2>
    <div class="type-index">${[
      ['Text and logic', ['str', 'bool']],
      ['Unsigned integers', ['u8', 'u16', 'u32', 'u64']],
      ['Signed integers', ['i8', 'i16', 'i32', 'i64']],
      ['Floating point', ['f32', 'f64']],
      ['Arrays and slices', ['array', 'slice']],
      ['Tuples and unit', ['tuple', 'unit']],
      ['Collections', ['Vec', 'Map', 'Set', 'VecDeque']],
      ['Possible outcomes', ['Option', 'Result']],
    ]
      .map(
        ([name, ids]) =>
          `<div><span>${name}</span><div>${ids.map((id) => codeLink(id)).join(' ')}</div></div>`,
      )
      .join('')}</div>
    <h2>Browse by topic</h2>
    <div class="directory">${topics
      .map(
        ([id, label, group]) =>
          `<div>${nav('topic/' + id, label)}<div>${group
            .split(' ')
            .slice(0, 4)
            .map((key) => codeLink(key))
            .join(' ')}</div></div>`,
      )
      .join('')}</div>
    <p class="byline">${nav('all', 'All ' + format(count) + ' public items')} · ${nav('modules', 'Modules')} · ${nav('examples', 'Examples')} · ${nav('about', 'About the reference')}</p>`
}
export function about() {
  return `<div class="eyebrow">Blood ${version}</div><h1>About this reference</h1>
  <p class="lead">This community reference covers the standard library shipped with Blood ${version}. The <a class="return-book" href="${esc(document.querySelector('.back').getAttribute('href'))}">book</a> teaches the language in order. Here you can go straight to a type or function.</p>
  <h2>Where the entries come from</h2>
  <p>We use <code>blood map</code> to list the public declarations and <code>blood show</code> to read the signatures and <a href="#documentation">documentation comments</a>. The catalog includes ${format(count)} named items, including the functions on services and traits. ${format(comments)} have comments in the source. Compiler-generated implementation records are omitted.</p>
  <p>The explanations and examples focus on common operations. When an entry has both, the original comments are under <strong>From the source</strong>. Some entries only have a signature. The source link goes to the matching <a href="https://github.com/anomalyco/blood/tree/v${version}/std">release of Blood ${arrow}</a>.</p>
  <h2>What you can run</h2>
  <p>We verified ${format(exampleCount)} tests with the native Blood compiler. ${format(inBrowser)} also run here with the book’s WebAssembly compiler and a subset of the library. The browser uses smaller implementations for some operations, including text, bytes and slices. The compiler runs on your device. Your edits stay in the current tab until you reload.</p>
  <p>For the complete library, download an example into a package called <code>tour</code> and use <code>blood test</code>. A few low-level helpers require an open file descriptor. We check their types and label them separately.</p>
  ${location.protocol === 'file:' ? '' : '<p><a href="./offline.html" download="Blood Standard Library.html">Download this reference</a> to search and run examples offline. Keep it beside <a href="../offline.html" download="The Blood Book.html">The Blood Book</a> if you want to switch between them.</p>'}
  <h2>Finding a name</h2>
  <p>Press <kbd>/</kbd> or <kbd>⌘ K</kbd> to search, then use the arrow keys and Enter. Try <a href="#search/string%20to%20bytes">string to bytes</a>, ${codeLink('Vec')} or ${codeLink('sys.Fs.read_text')}. You can copy a link to any entry.</p>
  <p><a href="https://github.com/kamellperry/blood-tour">Project on GitHub ${arrow}</a></p>`
}

export function row(item, local = false) {
  const label = local ? item.name : item.label
  return `<a class="item-row" href="#${item.id}"><span><code>${esc(label)}</code>${local ? '' : '<small>' + kinds[item.kind] + '</small>'}</span><span>${esc(summary(item))}</span></a>`
}
function section(title, html, open = false) {
  return `<details class="fold"${open ? ' open' : ''}><summary>${esc(title)}</summary>${html}</details>`
}
function examplePanel(item) {
  const { source } = item.example
  const test = source.includes('test "')
  const cmd = test ? 'blood test' : 'blood check'
  const qualifier = test ? 'Native Blood' : 'Type-checked helper'
  const native = item.runnable
    ? ''
    : `<div class="native">
    <p>${test ? 'This test uses the full library.' : 'This helper needs an open file descriptor. We checked its types without performing I/O.'} Save <code>example.blood</code> in a package named <code>tour</code> and run <code>${cmd}</code>.</p>
    ${section('Create a local package', `<p>In a directory where you want to keep the test, run these commands once.</p><pre>${color('blood new tour --lib\ncd tour', 'shell')}</pre><p>Place the downloaded file beside <code>package.blood</code>. Replace the previous example before trying another one.</p>`)}
    </div>`
  return `<section class="example">
    <div class="example-header"><h2>Example</h2>
      <div class="actions"><button id="reset-example" hidden>Reset</button><button id="edit-example" aria-pressed="false">Edit</button>
      <button id="copy-example">Copy</button><button id="download-example">Download</button></div>
    </div>
    <div class="listing"><pre id="example-source" tabindex="0">${color(source)}</pre>
    <textarea id="scratch" wrap="off" aria-label="Edit Blood example" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" hidden></textarea></div>
    <div class="example-bottom">${item.runnable ? '<button id="run-example" title="Run test (⌘ or Ctrl + Enter)"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M2 1L11 6 2 11Z"/></svg>Run test</button>' : '<span class="native-label">' + qualifier + '</span>'}
    <span class="test-state" role="status"></span></div>${native}</section>`
}

function reading(item) {
  const rows = explain(item)
  if (!rows.length) return ''
  const grid =
    '<dl class="signature-table">' +
    rows
      .map(
        ([field, desc]) =>
          `<div><dt><code>${typed(field, item)}</code></dt><dd>${inline(desc, item)}</dd></div>`,
      )
      .join('') +
    '</dl>'
  return section('Reading the signature', grid, !item.example && !item.doc)
}
function members(item) {
  if (!item.members?.length) return ''
  return (
    '<h2>' +
    (item.kind === 'enum' ? 'Variants' : 'Fields') +
    '</h2><dl class="signature-table">' +
    item.members
      .map(
        ([name, ty, doc]) =>
          `<div><dt><code>${esc(name)}${ty ? (item.kind === 'enum' ? ' ' : ': ') + typed(ty, item) : ''}</code></dt>${doc ? '<dd>' + inline(doc, item) + '</dd>' : ''}</div>`,
      )
      .join('') +
    '</dl>'
  )
}
function crumb(item) {
  if (!item.id.startsWith('std.')) return nav('std', 'std')
  const path = item.id.split('.')
  path.pop()
  return path.map((s, i) => nav(path.slice(0, i + 1).join('.'), s)).join(' <span>/</span> ')
}
export function detail(item) {
  const { label, kind, example, doc, file, children } = item
  const sig = item.sig ? item.sig + (item.value ? ' = ' + item.value : '') : ''
  const related = (example?.see || []).map(resolve).filter((other) => other && other !== item)
  const kindLabel = kind === 'module' ? 'Namespace' : kinds[kind]
  const intro =
    item.intro || (kind === 'module' ? 'Browse the declarations under `' + item.id + '`.' : '')
  const noDoc = !intro && sig
  return `<div class="item-head"><div class="crumbs">${crumb(item)}</div>
    <div class="entry-tools">${file ? `<a href="${esc(sourceLink(item))}" title="${esc(file)}">Source ${arrow}</a>` : ''}<button id="copy-link">Copy link</button></div></div>
    <div class="eyebrow">${kindLabel}${children.length ? `<button id="jump-children">${children.length} ${children.every((i) => i.kind === 'fn') ? 'functions' : 'entries'} ↓</button>` : ''}</div>
    <h1 class="${kind === 'guide' ? '' : 'identifier'}">${esc(label)}</h1>
    ${sig ? `<pre class="declaration"><code>${typed(sig, item)}</code></pre>` : ''}
    <div class="lead">${prose(intro, item)}</div>
    ${noDoc ? '<p class="missing">The release has no documentation comment for this item. See the source for its implementation.</p>' : ''}
    ${reading(item)}
    ${example ? examplePanel(item) : ''}
    ${example?.notes ? '<div class="explanation">' + prose(example.notes, item) + '</div>' : ''}
    ${members(item)}
    ${example && doc && doc !== intro ? section('From the source', prose(doc, item)) : ''}
    ${related.length ? '<div class="related"><strong>See also</strong>' + related.map((i) => codeLink(i.id)).join(' ') + '</div>' : ''}
    ${children.length ? '<div id="children"></div>' : ''}
    <p class="byline">Blood ${version} · ${file ? '<a href="' + esc(sourceLink(item)) + '">' + esc(file) + ' ' + arrow + '</a>' : nav('about', 'About this reference')}</p>`
}
export function listing(title, description) {
  return `<div class="eyebrow">${nav('std', 'Standard Library')}</div><h1>${esc(title)}</h1><p class="lead">${esc(description)}</p><div id="children"></div>`
}
export function directory(route) {
  if (route === 'modules')
    return [
      'Modules',
      'Explore the namespaces immediately under std.',
      all.filter((item) => item.kind === 'module' && item.parent === 'std'),
    ]
  if (route === 'all')
    return [
      'All items',
      'Browse every named public declaration in this release.',
      all.filter((item) => item.file),
    ]
  if (route === 'examples')
    return [
      'Examples',
      'Find an example to run here or download for the full Blood compiler.',
      all.filter((item) => item.example),
    ]
  if (route === 'types')
    return [
      'Types',
      'Start with the types built into the language, then explore the standard library.',
      types.map(resolve),
    ]
  const topic = topics.find(([id]) => route === 'topic/' + id)
  if (topic) return [topic[1], '', topic[2].split(' ').map(resolve)]
}
