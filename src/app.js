import { home, playground, chapters, pages, bySlug } from './guide.js'
import { execute, warmup } from './runner.js'
import { esc, color } from './highlight.js'

const $ = (s) => document.querySelector(s)
const searchable = [home, playground, ...pages]
function fmt(s) {
  return s.replace(
    /`([^`]+)`|\[([^\]]+)\]\(((?:#|https:\/\/)[^)]+)\)|[<>&"]/g,
    (raw, code, label, href) => {
      if (code)
        return '<code>' + color(code, code.startsWith('blood ') ? 'shell' : 'blood') + '</code>'
      if (href) return '<a href="' + esc(href) + '">' + esc(label) + '</a>'
      return esc(raw)
    },
  )
}
const bundled = new Set(pages.filter((page) => page.code).map((page) => page.code))
const engine = (code) => (bundled.has(code) ? 'WebAssembly' : 'Blood VM')
const memory = new Map()
function get(k) {
  try {
    return memory.get(k) ?? localStorage.getItem('blood-tour:' + k)
  } catch {
    return memory.get(k)
  }
}
function save(k, v) {
  memory.set(k, v)
  try {
    localStorage.setItem('blood-tour:' + k, v)
    return true
  } catch {
    return false
  }
}
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K'
let current
const nav = $('nav')
const done = (page) => get(page.slug + ':done') === '1'

function sidebar() {
  const opened = [...nav.querySelectorAll('details')].map((d) => d.open)
  nav.innerHTML = chapters
    .map(({ title, pages }, i) => {
      const active = pages.some((page) => page.slug === current.slug)
      return (
        '<details ' +
        (active || (opened[i] ?? i === 0) ? 'open' : '') +
        '><summary>' +
        title +
        '</summary>' +
        pages
          .map(
            (page) =>
              '<a href="#' +
              page.slug +
              '"' +
              (page.slug === current.slug ? ' class="active" aria-current="page"' : '') +
              '>' +
              page.title +
              (done(page) ? '<i aria-label="Completed">✓</i>' : '') +
              '</a>',
          )
          .join('') +
        '</details>'
      )
    })
    .join('')
  for (const link of document.querySelectorAll('.play-link')) {
    if (current === playground) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  revealChapter()
}
function revealChapter() {
  const a = $('nav .active')
  if (!a) return
  const r = a.getBoundingClientRect()
  if (r.bottom > innerHeight || r.top < 70) $('aside').scrollTop += r.top - innerHeight * 0.45
}

function contents() {
  return (
    '<div class="opening"><h1>' +
    home.title +
    '</h1><p>' +
    home.intro +
    '</p>' +
    '<p>Follow a record shop from its first sale to a working playlist. Run each example in your browser.</p>' +
    '<div class="entry-links"><a href="#hello-blood">Write your first program →</a><a href="#installation">Install Blood</a></div></div>' +
    '<ol class="chapters">' +
    chapters
      .map(
        ({ title, description, pages }, i) =>
          '<li><a href="#' +
          pages[0].slug +
          '"><span>' +
          String(i + 1).padStart(2, '0') +
          '</span><div><h2>' +
          title +
          '</h2><p>' +
          description +
          '</p></div></a></li>',
      )
      .join('') +
    '</ol>'
  )
}

const drafts = [
  { slug: 'playground', title: 'My program', code: playground.code },
  { slug: 'playground/blank', title: 'Blank file', code: '' },
  {
    slug: 'playground/tests',
    title: 'With a test',
    code: 'namespace tour\n\npriv fn double(n: u64) -> u64 {\n    n * 2\n}\n\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {\n    std.sys.Stdio.write_out("${double(21)}\\n")?\n}\n\ntest "double a number" {\n    assert double(21) == 42\n}\n',
  },
]
function openPlayground(slug) {
  const choices = [...drafts]
  for (const page of pages) {
    const key = 'playground/' + page.slug
    if (page.code && (key === slug || get(key) != null)) {
      choices.push({ slug: key, title: page.title, code: get(page.slug) ?? page.code })
    }
  }
  const draft = choices.find((d) => d.slug === slug) ?? choices[0]
  $('main').innerHTML =
    '<article class="playground"><h1>Playground</h1>' +
    '<div class="drafts"><select aria-label="Playground file">' +
    choices
      .map(
        (d) =>
          '<option value="' +
          d.slug +
          '"' +
          (d === draft ? ' selected' : '') +
          '>' +
          esc(d.title) +
          '</option>',
      )
      .join('') +
    '</select><span id="saved"></span></div>' +
    lab(true) +
    '<div class="links"><a href="#syntax-at-a-glance">Syntax reference</a><a href="#how-the-tour-works">Browser limits</a>' +
    (bySlug.has(slug.split('/')[1])
      ? '<a href="#' + slug.split('/')[1] + '">Return to lesson</a>'
      : '') +
    '</div></article>'
  $('.drafts select').onchange = (e) => {
    location.hash = e.target.value
  }
  editor(draft, true)
}

const copyButton = `<button type="button" class="copy" aria-label="Copy code">
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <g><rect x="7" y="7" width="10.5" height="10.5" rx="2"/><path d="M12.75 4V3.75A1.75 1.75 0 0 0 11 2H4A2 2 0 0 0 2 4v7a1.75 1.75 0 0 0 1.75 1.75H4"/></g>
    <path class="check" d="m3.25 10.5 4.5 4.5 9-10"/>
  </svg>
  <span role="status"></span>
</button>`

function enableCopy(button) {
  const feedback = button.querySelector('[role=status]')
  let timer
  button.onclick = async () => {
    const source = button
      .closest('.snippet, .lab')
      .querySelector('textarea, pre:not([aria-hidden])')
    const editor = source instanceof HTMLTextAreaElement
    clearTimeout(timer)
    try {
      await navigator.clipboard.writeText(editor ? source.value : source.textContent)
      button.classList.add('copied')
      feedback.textContent = 'Copied'
    } catch {
      if (editor) source.select()
      else window.getSelection().selectAllChildren(source)
      feedback.textContent = 'Text selected. Copy manually.'
    }
    timer = setTimeout(() => {
      feedback.textContent = ''
      button.classList.remove('copied')
    }, 1800)
  }
}

function snippet({ language, lines }) {
  return (
    '<div class="snippet"><pre data-language="' +
    language +
    '">' +
    color(lines.join('\n'), language) +
    '</pre>' +
    copyButton +
    '</div>'
  )
}
function lab(play) {
  const extra = play ? '<button id="download">Download</button>' : ''
  const fork = play
    ? ''
    : '<a class="fork" href="#playground/' +
      current.slug +
      '">' +
      (get('playground/' + current.slug) == null ? 'Open in playground' : 'Open saved copy') +
      '</a>'
  return `<div class="lab">
    <div class="bar"><code>main.blood</code>${copyButton}<button id="reset">Reset</button>${extra}</div>
    <div class="edit">
      <div class="nums" aria-hidden="true"></div><pre aria-hidden="true"></pre>
      <textarea aria-label="Blood source code" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
      <div class="sweep"></div>
    </div>
    <div class="controls">
      <button class="primary" title="Run program (Ctrl or ⌘ Enter)" data-mode="run">Run</button>
      <button data-mode="test">Test</button>${fork}<a href="#how-the-tour-works" id="engine"></a>
    </div>
    <div class="output" aria-live="polite"><label></label><pre></pre></div>
  </div>`
}
function editor(p, play) {
  warmup()
  const area = $('textarea'),
    pre = $('.edit pre'),
    nums = $('.nums'),
    out = $('.output'),
    label = out.querySelector('label'),
    result = out.querySelector('pre')
  let previous
  const saved = get(p.slug) ?? (p.slug === 'starter-editor' ? get('start') : null)
  const oldHello =
    'namespace tour\n\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {\n    std.sys.Stdio.write_out("Welcome to Side A!\\n")?\n}\n'
  area.value = p.slug === 'hello-blood' && saved === oldHello ? p.code : (saved ?? p.code)
  if (play) {
    $('#download').onclick = () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([area.value], { type: 'text/plain;charset=utf-8' }))
      link.download = 'main.blood'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  }
  function align() {
    pre.style.transform = 'translate(' + -area.scrollLeft + 'px,' + -area.scrollTop + 'px)'
    nums.style.transform = 'translateY(' + -area.scrollTop + 'px)'
  }

  function resize() {
    const h = pre.offsetHeight
    const height = play
      ? Math.max(310, innerHeight * 0.51)
      : Math.min(Math.max(288, innerHeight * 0.58), Math.max(150, h + 9))
    $('.edit').style.height = height + 'px'
    align()
  }
  window.onresize = resize
  function update() {
    let n = area.value.split('\n').length
    pre.innerHTML = color(area.value)
    nums.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n')
    resize()
    align()
    const stored = save(p.slug, area.value)
    if (play) $('#saved').textContent = stored ? 'Saved in this browser' : 'Kept in this tab only'

    $('[data-mode=test]').hidden = !/\btest\s+"/.test(area.value)
    $('#reset').disabled = area.value === p.code && previous == null
    if (play) {
      label.textContent = 'Output'
      result.textContent = area.value.trim()
        ? 'Run the program to see its output.'
        : 'Start with a namespace and a main function.'
      $('#engine').textContent = engine(area.value)
      out.classList.remove('bad')
      return
    }
    label.textContent = 'Expected'
    result.textContent = p.output
    out.classList.remove('bad')
    $('#engine').textContent = engine(area.value)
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
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.isComposing) {
      const line = area.value.slice(0, area.selectionStart).split('\n').at(-1)
      const indent = line.match(/^\s*/)[0] + (line.trimEnd().endsWith('{') ? '    ' : '')
      if (indent && document.execCommand('insertText', false, '\n' + indent)) e.preventDefault()
      return
    }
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
        $('#engine').textContent = mode === 'test' ? 'Blood VM' : engine(code)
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
function lesson(p) {
  const base = 'https://github.com/anomalyco/blood/blob/v0.0.22/'
  const guide =
    base +
    (['std', 'overview'].includes(p.topic)
      ? 'skills/blood/SKILL.md'
      : 'docs/guide/' + p.topic + '.md')
  return (
    lab(false) +
    p.paragraphs.map((s) => '<p>' + fmt(s) + '</p>').join('') +
    '<section class="try"><h2>Exercise</h2><p>' +
    fmt(p.task) +
    '</p><details><summary>Show hint</summary><p>' +
    fmt(p.hint) +
    '</p></details></section>' +
    '<div class="links"><a href="#syntax-at-a-glance">Syntax reference</a><a target="_blank" rel="noopener" href="' +
    guide +
    '">Blood documentation</a></div>'
  )
}
function guidePage(p) {
  let html = p.sections
    .map(
      ([h, ...items]) =>
        '<section><h2>' +
        h +
        '</h2>' +
        items.map((t) => (typeof t !== 'string' ? snippet(t) : '<p>' + fmt(t) + '</p>')).join('') +
        '</section>',
    )
    .join('')
  if (p.slug === 'how-the-tour-works' && location.protocol !== 'file:') {
    html +=
      '<div class="links"><a href="./offline.html" download="A Tour of Blood.html">Download the offline tour</a></div>'
  }
  return html
}
function bookPage(p) {
  const i = pages.indexOf(p)
  const prev = pages[i - 1] ?? home
  const next = pages[i + 1] ?? home
  const skip =
    p.slug === 'hello-blood'
      ? '<p class="skip">Staying in the browser? Continue to <a href="#variables-and-numbers">Variables and types</a>.</p>'
      : ''
  $('main').innerHTML =
    '<article><div class="folio"><a href="#start">' +
    p.chapter +
    '</a><span>' +
    p.number +
    '</span></div><h1>' +
    p.title +
    '</h1><p>' +
    fmt(p.intro) +
    '</p>' +
    (p.code ? lesson(p) : guidePage(p)) +
    skip +
    '<footer><a rel="prev" href="#' +
    prev.slug +
    '">← Previous</a><button id="complete"></button>' +
    '<a rel="next" href="#' +
    next.slug +
    '">' +
    next.title +
    ' →</a></footer></article>'
  if (p.code) editor(p, false)
  const mark = $('#complete')
  function marked() {
    mark.textContent = done(p) ? '✓ Completed' : 'Mark complete'
    mark.setAttribute('aria-pressed', String(done(p)))
  }
  mark.onclick = () => {
    save(p.slug + ':done', done(p) ? '0' : '1')
    marked()
    sidebar()
  }
  marked()
}
function closeMenu() {
  $('aside').classList.remove('show')
  $('#menu').setAttribute('aria-expanded', 'false')
}
function render() {
  window.onresize = null
  if (dialog.open) dialog.close()
  closeMenu()
  const slug = location.hash.slice(1)
  current = slug.startsWith('playground/') ? playground : (bySlug.get(slug) ?? home)
  document.title = current === home ? home.title : current.title + ' · ' + home.title
  sidebar()
  if (current === playground) openPlayground(slug)
  else if (current === home) $('main').innerHTML = '<article>' + contents() + '</article>'
  else bookPage(current)

  document.querySelectorAll('.copy').forEach(enableCopy)
  window.scrollTo(0, 0)
}
const dialog = $('dialog'),
  input = $('input'),
  results = $('#results')
function filter() {
  let q = input.value.toLowerCase().trim(),
    hits = searchable
      .filter((p) =>
        ((p.chapter || 'A tour of Blood') + ' ' + JSON.stringify(p)).toLowerCase().includes(q),
      )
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
          (p.chapter || 'A tour of Blood') +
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

$('#menu').onclick = () => {
  $('#menu').setAttribute('aria-expanded', String($('aside').classList.toggle('show')))
  revealChapter()
}
$('aside').onclick = (event) => {
  if (event.target.closest('a')) closeMenu()
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('aside, #menu')) closeMenu()
})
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
