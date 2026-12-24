import { lessons as examples } from './lessons.js'
import { zed, refs, welcome, running } from './book.js'
import { execute } from './runner.js'
const $ = (s) => document.querySelector(s)
const [starter, ...lessons] = examples
const start = [welcome, zed, running]
const pages = [...start, ...lessons, ...refs],
  groups = ['Start here', 'A tour of Blood', 'Beyond the basics', 'Effective Blood', 'Reference'],
  starts = [
    0,
    start.length,
    start.length + 10,
    start.length + 21,
    start.length + lessons.length,
    pages.length,
  ]
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const fmt = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')

function color(s) {
  let out = '',
    pos = 0
  for (let m of s.matchAll(
    /\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|\b(?:priv|pub|fn|let|if|else|is|namespace|needs|fails|fail|match|mut|move|for|while|in|return|struct|enum|test|assert|provide|true|false|fork|scope|try|catch|break|continue|u64|i64|bool|str|f64|[A-Z]\w*|\d+)\b/g,
  )) {
    const t = m[0],
      c =
        t[0] === '/'
          ? 'comment'
          : t[0] === '"'
            ? 'str'
            : /^\d/.test(t)
              ? 'num'
              : /^([A-Z]|u64|i64|bool|str|f64)/.test(t)
                ? 'ty'
                : 'kw'
    out += esc(s.slice(pos, m.index)) + '<span class="' + c + '">' + esc(t) + '</span>'
    pos = m.index + t.length
  }
  return out + esc(s.slice(pos))
}
const memory = new Map()
function get(k) {
  try {
    return localStorage.getItem('blood-tour:' + k) ?? memory.get(k)
  } catch {
    return memory.get(k)
  }
}
function save(k, v) {
  memory.set(k, v)
  try {
    localStorage.setItem('blood-tour:' + k, v)
  } catch {}
}
pages.forEach((p, i) => {
  p.slug =
    i === 1
      ? 'your-first-project'
      : i === 2
        ? 'how-the-tour-works'
        : i
          ? p.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/-$/, '')
          : 'start'
  p.group = starts.findIndex((n) => n > i) - 1
  p.index = i
  p.done = get(p.slug + ':done') === '1'
})
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K'
let current
const nav = $('nav')

function sidebar() {
  const opened = [...nav.querySelectorAll('details')].map((d) => d.open)
  nav.innerHTML = groups
    .map(
      (g, n) =>
        '<details ' +
        ((opened[n] ?? n < 2) ? 'open' : '') +
        '><summary>' +
        g +
        '</summary>' +
        pages
          .filter((p) => p.group === n)
          .map(
            (p) =>
              '<a href="#' +
              p.slug +
              '" ' +
              (p === current ? 'class="active" aria-current="page"' : '') +
              '>' +
              p.title +
              (p.done ? '<i aria-label="Completed">✓</i>' : '') +
              '</a>',
          )
          .join('') +
        '</details>',
    )
    .join('')
  const a = $('nav .active')
  a.parentElement.open = true
  let r = a.getBoundingClientRect()
  if (r.bottom > innerHeight || r.top < 60) $('aside').scrollTop += r.top - innerHeight * 0.45
}
function snippet(lines) {
  return (
    '<div class="snippet"><pre class="' +
    (lines.some((l) => l.length > 58) ? 'long' : '') +
    '">' +
    esc(lines.join('\n')) +
    '</pre><button class="copy">Copy</button></div>'
  )
}
function lab() {
  return '<div class="lab"><div class="bar"><code>main.blood</code><button id="reset">Reset</button><button class="copy">Copy</button></div><div class="edit"><div class="nums" aria-hidden="true"></div><pre aria-hidden="true"></pre><textarea aria-label="Blood source code" spellcheck="false" wrap="off" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea><div class="sweep"></div></div><div class="controls"><button class="primary" title="Run program (Ctrl or ⌘ Enter)" data-mode="run">Run</button><button data-mode="test">Test</button><a href="#how-the-tour-works" id="engine"></a></div><div class="output" aria-live="polite"><label></label><pre></pre></div></div>'
}
function editor(p) {
  const area = $('textarea'),
    pre = $('.edit pre'),
    nums = $('.nums'),
    out = $('.output'),
    label = out.querySelector('label'),
    result = out.querySelector('pre')
  let previous
  area.value = get(p.slug) ?? p.code
  function align() {
    pre.style.transform = 'translate(' + -area.scrollLeft + 'px,' + -area.scrollTop + 'px)'
    nums.style.transform = 'translateY(' + -area.scrollTop + 'px)'
  }

  function resize() {
    const h = pre.offsetHeight
    $('.edit').style.height =
      Math.min(Math.max(245, innerHeight * 0.53), Math.max(150, h + 9)) + 'px'
    align()
  }
  window.onresize = resize
  function update() {
    let n = area.value.split('\n').length
    pre.innerHTML = color(area.value)
    nums.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n')
    resize()
    align()
    save(p.slug, area.value)

    $('[data-mode=test]').hidden = !/\btest\s+"/.test(area.value)
    $('#reset').disabled = area.value === p.code && previous == null
    label.textContent = 'Expected'
    result.textContent = p.output
    out.classList.remove('bad')
    $('#engine').textContent = area.value === p.code ? 'WebAssembly' : 'Blood VM'
    if (area.value !== p.code) {
      label.textContent = 'Output'
      result.textContent = 'Press Run to see your changes.'
    }
  }
  area.oninput = () => {
    update()
    $('#reset').textContent = 'Reset'
  }
  area.onscroll = align
  update()

  $('#reset').onclick = (e) => {
    if (previous != null && area.value === p.code) {
      area.value = previous
      previous = null
      e.target.textContent = 'Reset'
    } else if (area.value !== p.code) {
      previous = area.value
      area.value = p.code
      e.target.textContent = 'Undo reset'
    }
    update()
  }
  area.onkeydown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      $('[data-mode=run]').click()
    }
  }

  function pointToError(message, code) {
    const m = message.match(/main\.blood:(\d+):(\d+)/)
    if (!m) return
    const line = Number(m[1]) - 1,
      lines = code.split('\n')
    if (line < 0 || line >= lines.length || !lines[line].length) return
    const col = Math.max(0, Math.min(lines[line].length - 1, Number(m[2]) - 1))
    const offset = lines.slice(0, line).reduce((n, s) => n + s.length + 1, 0) + col
    const length = code.slice(offset).match(/^[A-Za-z_0-9]+/)?.[0].length || 1
    pre.innerHTML =
      color(code.slice(0, offset)) +
      '<mark>' +
      esc(code.slice(offset, offset + length)) +
      '</mark>' +
      color(code.slice(offset + length))
    const spot = pre.querySelector('mark')
    if (spot.offsetTop < area.scrollTop || spot.offsetTop + 24 > area.scrollTop + area.clientHeight)
      area.scrollTop = Math.max(0, spot.offsetTop - area.clientHeight / 2)
    if (
      spot.offsetLeft < area.scrollLeft ||
      spot.offsetLeft + spot.offsetWidth > area.scrollLeft + area.clientWidth
    )
      area.scrollLeft = Math.max(0, spot.offsetLeft - 45)
    align()
  }
  const panel = area.parentElement
  let buttons = [...document.querySelectorAll('[data-mode]')]
  buttons.forEach(
    (b) =>
      (b.onclick = async () => {
        let code = area.value,
          mode = b.dataset.mode
        $('#engine').textContent =
          mode === 'test' || code !== p.code ? 'Blood VM' : 'WebAssembly'
        panel.classList.add('busy')
        pre.innerHTML = color(code)
        buttons.forEach((x) => (x.disabled = true))
        label.textContent = 'Output'
        result.textContent = 'Working…'
        out.classList.remove('bad')
        try {
          const text = await execute(code, mode, (message) => {
            if (area.value === code && area.isConnected) result.textContent = message
          })
          if (area.value === code && area.isConnected) {
            label.textContent = mode === 'test' ? 'Tests' : 'Output'
            result.textContent = text || 'Finished without output.'
          }
        } catch (error) {
          if (area.value === code && area.isConnected) {
            label.textContent = 'Error'
            out.classList.add('bad')
            result.textContent = error.message
            pointToError(error.message, code)
          }
        } finally {
          panel.classList.remove('busy')
          buttons.forEach((x) => (x.disabled = false))
        }
      }),
  )
}
const upstream = 'https://github.com/anomalyco/blood/tree/v0.0.22/'
function render() {
  window.onresize = null
  if (dialog.open) dialog.close()
  let p = (current = pages.find((x) => x.slug === location.hash.slice(1)) || pages[0]),
    i = p.index

  document.title = p.title + ' — A tour of Blood'
  $('aside').classList.remove('show')
  $('#menu').setAttribute('aria-expanded', 'false')
  sidebar()
  const title = '<h1>' + p.title + '</h1><p>' + fmt(p.intro) + '</p>'
  const guide =
    upstream.replace('/tree/', '/blob/') +
    (['std', 'overview'].includes(p.topic)
      ? 'skills/blood/SKILL.md'
      : 'docs/guide/' + p.topic + '.md')
  const lesson = () =>
    lab() +
    p.paragraphs.map((s) => '<p>' + fmt(s) + '</p>').join('') +
    '<section class="try"><h2>Exercise</h2><p>' +
    fmt(p.task) +
    '</p><details><summary>Show hint</summary><p>' +
    fmt(p.hint) +
    '</p></details></section><div class="links"><a href="#syntax-at-a-glance">Syntax reference</a><a target="_blank" rel="noopener" href="' +
    guide +
    '">Blood documentation</a></div>'
  const text = () =>
    p.sections
      .map(
        ([h, ...items]) =>
          '<section><h2>' +
          h +
          '</h2>' +
          items.map((t) => (Array.isArray(t) ? snippet(t) : '<p>' + fmt(t) + '</p>')).join('') +
          '</section>',
      )
      .join('')
  let body = p.code ? lesson() : i === 0 ? lab() + text() : text()
  if (p === running) {
    const download = location.protocol === 'file:'
      ? ''
      : '<a href="./offline.html" download="A Tour of Blood.html">Download the offline tour</a>'
    body += '<div class="links">' + download +
      '<a href="https://github.com/anomalyco/blood#get-started">Install Blood</a></div>'
  }
  if (i === 1)
    body +=
      '<div class="links"><a href="https://github.com/anomalyco/blood#get-started">Install Blood</a><a href="https://github.com/shardmods/zed-blood">Zed extension</a></div>'
  if (p.group === 4)
    body +=
      '<div class="links"><a href="' + upstream + 'docs/guide/">Official Blood guides</a></div>'
  if (!i)
    body +=
      '<div class="links"><a href="#how-the-tour-works">How the browser runs code</a><a href="https://github.com/anomalyco/blood#get-started">Install Blood</a></div>'
  const next = i === 0 ? pages[3] : pages[i + 1]
  $('main').innerHTML =
    '<article>' +
    title +
    body +
    '<footer>' +
    (i ? '<a href="#' + pages[i - 1].slug + '">← Previous</a>' : '') +
    '<button id="complete"></button>' +
    (next
      ? '<a rel="next" href="#' + next.slug + '">' + (i ? next.title : 'Start the tour') + ' →</a>'
      : '<a href="#start">Back to start</a>') +
    '</footer></article>'
  if (p.code || !i) editor(i ? p : starter)
  let mark = $('#complete')
  function marked() {
    mark.textContent = p.done ? '✓ Completed' : 'Mark complete'
    mark.setAttribute('aria-pressed', String(p.done))
  }
  mark.onclick = () => {
    p.done = !p.done
    save(p.slug + ':done', p.done ? '1' : '0')
    marked()
    sidebar()
  }
  marked()
  document.querySelectorAll('.copy').forEach(
    (btn) =>
      (btn.onclick = async () => {
        const s = btn.closest('.lab') ? $('textarea').value : btn.previousElementSibling.textContent
        try {
          await navigator.clipboard.writeText(s)
          btn.textContent = 'Copied'
        } catch {
          btn.textContent = 'Select text'
        }
        setTimeout(() => (btn.textContent = 'Copy'), 1600)
      }),
  )
  window.scrollTo(0, 0)
}
const dialog = $('dialog'),
  input = $('input'),
  results = $('#results')
function filter() {
  let q = input.value.toLowerCase().trim(),
    hits = pages
      .filter((p) => (groups[p.group] + ' ' + JSON.stringify(p)).toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(b.title.toLowerCase().includes(q)) - Number(a.title.toLowerCase().includes(q)),
      )
  results.innerHTML =
    hits
      .map(
        (p, i) =>
          '<a class="' +
          (!i ? 'chosen' : '') +
          '" href="#' +
          p.slug +
          '">' +
          p.title +
          '<small>' +
          groups[p.group] +
          '</small></a>',
      )
      .join('') || '<p>No matches. Try a shorter phrase.</p>'
  results.scrollTop = 0
}
$('#search').onclick = () => {
  input.value = ''
  filter()
  dialog.showModal()
  input.focus()
}
input.oninput = filter
$('#close').onclick = () => dialog.close()
results.onclick = () => dialog.close()
input.onkeydown = (e) => {
  let a = $('.chosen')
  if (!a) return
  if (e.key === 'Enter') {
    e.preventDefault()
    a.click()
    return
  }
  if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
    let b = e.key === 'ArrowDown' ? a.nextElementSibling : a.previousElementSibling
    if (b) {
      a.className = ''
      b.className = 'chosen'
      b.scrollIntoView({ block: 'nearest' })
    }
  }
}
$('#menu').onclick = () =>
  $('#menu').setAttribute('aria-expanded', $('aside').classList.toggle('show'))
nav.onclick = (e) => {
  if (e.target.closest('a')) {
    $('aside').classList.remove('show')
    $('#menu').setAttribute('aria-expanded', 'false')
  }
}
document.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    $('#search').click()
  }
  if (e.key === 'Escape') {
    $('aside').classList.remove('show')
    $('#menu').setAttribute('aria-expanded', 'false')
  }
}
window.onhashchange = render
render()
function displayTheme(theme) {
  document.documentElement.dataset.theme = theme
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  for (const btn of document.querySelectorAll('.theme')) {
    btn.title = label
    btn.setAttribute('aria-label', label)
  }
}
displayTheme(document.documentElement.dataset.theme)
for (const btn of document.querySelectorAll('.theme'))
  btn.onclick = () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    displayTheme(theme)
    save('theme', theme)
  }
window.addEventListener('storage', (e) => {
  if (e.key === 'blood-tour:theme') displayTheme(e.newValue === 'light' ? 'light' : 'dark')
})
