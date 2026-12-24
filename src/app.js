import { home, playground, chapters, pages, bySlug } from './guide.js'
import { methodPages } from './reference.js'
import { listing } from './pages.js'
import { search } from './search.js'
import earlierLessons from './previous.json'
import { execute, warmup } from './runner.js'
import { esc, color } from './highlight.js'

const $ = (s) => document.querySelector(s)
function fmt(s) {
  return s.replace(
    /`([^`]+)`|\[([^\]]+)\]\(((?:#|https:\/\/)[^)]+)\)|\*\*([^*]+)\*\*|[<>&"]/g,
    (raw, code, label, href, bold) => {
      if (code) return '<code>' + esc(code) + '</code>'
      if (href) return '<a href="' + esc(href) + '">' + esc(label) + '</a>'
      if (bold) return '<strong>' + esc(bold) + '</strong>'
      return esc(raw)
    },
  )
}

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
// The two downloads live side by side. The built site keeps the reference under std/.
if (location.protocol === 'file:' && location.pathname.endsWith('/The%20Blood%20Book.html')) {
  $('.library-link').href = './Blood%20Standard%20Library.html'
}
const mobile = matchMedia('(max-width: 900px)')
const menu = $('#menu')
const navigation = $('#navigation')
const contentsPanel = $('#contents')
const panel = $('.nav-panel')
const bookKey = (page) => 'book/' + page.slug
const done = (page) => get(bookKey(page) + ':done') === '1'

function sidebar() {
  const activeSlug = current.method ? 'vec-methods' : current.slug
  const opened = [...nav.querySelectorAll('details')].map((d) => d.open)
  nav.innerHTML = chapters
    .map(({ title, pages }, i) => {
      const active = pages.some((page) => page.slug === activeSlug)
      return (
        '<details ' +
        (active || (opened[i] ?? i === 0) ? 'open' : '') +
        '><summary><span class="chapter-index" aria-hidden="true">' +
        String(i + 1).padStart(2, '0') +
        '</span><span>' +
        title +
        '</span></summary>' +
        pages
          .map(
            (page) =>
              '<a href="#' +
              page.slug +
              '"' +
              (page.slug === activeSlug ? ' class="active ruby" aria-current="page"' : '') +
              '>' +
              (page.slug === activeSlug
                ? '<span class="page-marker" aria-hidden="true"></span>'
                : '') +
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
  if (mobile.matches) {
    if (!contentsPanel.classList.contains('show')) return
    if (a) a.closest('details').open = true
    const top = a
      ? a.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop
      : 0
    const height = panel.clientHeight - 40
    panel.scrollTop = top + (a?.offsetHeight ?? 0) <= height ? 0 : top - height * 0.35
    return
  }
  if (!a) return
  const r = a.getBoundingClientRect()
  if (r.bottom > innerHeight || r.top < 70) contentsPanel.scrollTop += r.top - innerHeight * 0.45
}

function contents() {
  return (
    '<div class="opening"><h1>' +
    home.title +
    '</h1><p>' +
    home.intro +
    '</p>' +
    '<p>If you’ve used variables, functions and loops, you know enough to start. Run your first program right here. You’ll need a terminal when you start working with several files.</p>' +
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
function archivedDrafts() {
  const edits = []
  for (const page of earlierLessons) {
    const key = 'playground/archive/' + page.slug
    const code = get(page.slug) ?? (page.slug === 'starter-editor' ? get('start') : null)
    if ((code != null && code !== page.code) || get(key) != null) {
      edits.push({ slug: key, title: 'Earlier draft · ' + page.title, code: code ?? page.code })
    }
  }
  return edits
}

function openPlayground(slug) {
  const choices = [...drafts]
  for (const page of [...pages, ...methodPages]) {
    const key = 'playground/' + page.slug
    if (page.code && (key === slug || get(key) != null)) {
      choices.push({
        slug: key,
        title: page.title,
        code: page.code,
        initial: get(bookKey(page)),
        from: page,
      })
    }
  }
  choices.push(...archivedDrafts())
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
    (draft.from
      ? '<a href="#' + draft.from.slug + '">Back to ' + esc(draft.from.title) + '</a>'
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

function showOverflow(pre) {
  const end = pre.scrollWidth - pre.clientWidth
  pre.classList.toggle('more-left', pre.scrollLeft > 1)
  pre.classList.toggle('more-right', end - pre.scrollLeft > 1)
}
const snippets = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    if (target.scrollWidth > target.clientWidth + 1) target.tabIndex = 0
    else target.removeAttribute('tabindex')
    showOverflow(target)
  }
})
function snippet({ language, lines, file }) {
  const code =
    '<div class="snippet"><pre data-language="' +
    language +
    '">' +
    color(lines.join('\n'), language) +
    '</pre>' +
    copyButton +
    '</div>'
  return file ? '<figure><figcaption>' + esc(file) + '</figcaption>' + code + '</figure>' : code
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
      <textarea wrap="off" aria-label="Blood source code" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
      <div class="sweep"></div>
    </div>
    <div class="controls">
      <button class="primary" title="Run program (Ctrl or ⌘ Enter)" data-mode="run">Run</button>
      <button data-mode="test">Test</button>${fork}
    </div>
    <div class="output" aria-live="polite" hidden><label></label><pre></pre></div>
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
  const key = play ? p.slug : bookKey(p)
  const saved = get(key)
  const oldDefault = earlierLessons.find((x) => x.slug === 'hello-blood').code
  area.value =
    p.slug === 'playground' && saved === oldDefault ? p.code : (saved ?? p.initial ?? p.code)
  const runButton = $('[data-mode=run]')
  const testButton = $('[data-mode=test]')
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
    if (play) {
      $('#saved').textContent = save(key, area.value)
        ? 'Saved in this browser'
        : 'Kept in this tab only'
    } else if (area.value !== p.code || get(key) != null) save(key, area.value)
    const tests = /(?:^|[;}])\s*test\s+"/m.test(area.value)
    const testOnly = tests && !/\bfn\s+main\s*\(/.test(area.value)
    testButton.hidden = !tests
    testButton.classList.toggle('primary', testOnly)
    runButton.hidden = testOnly
    $('#reset').disabled = area.value === p.code && previous == null
    out.hidden = true
    label.textContent = ''
    result.textContent = ''
    out.classList.remove('bad')
  }
  area.oninput = () => {
    previous = null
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
      const action = runButton.hidden ? testButton : runButton
      action.click()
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
  function revealOutput() {
    const controls = runButton.parentElement.getBoundingClientRect()
    if (
      controls.bottom > 0 &&
      controls.top < innerHeight &&
      result.getBoundingClientRect().bottom > innerHeight
    ) {
      out.scrollIntoView({ block: 'nearest' })
    }
  }
  const panel = area.parentElement
  let buttons = [...document.querySelectorAll('[data-mode]')]
  buttons.forEach(
    (b) =>
      (b.onclick = async () => {
        let code = area.value,
          mode = b.dataset.mode
        out.hidden = false
        panel.classList.add('busy')
        pre.innerHTML = color(code)
        buttons.forEach((x) => (x.disabled = true))
        label.textContent = 'Output'
        result.textContent = mode === 'run' ? 'Running…' : 'Running tests…'
        out.classList.remove('bad')
        revealOutput()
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
          if (area.isConnected && area.value === code) revealOutput()
          panel.classList.remove('busy')
          buttons.forEach((x) => (x.disabled = false))
        }
      }),
  )
}
function renderTable([head, ...rows]) {
  const header = head.map((t) => '<th scope="col">' + fmt(t) + '</th>').join('')
  const body = rows
    .map((row) => '<tr>' + row.map((t) => '<td>' + fmt(t) + '</td>').join('') + '</tr>')
    .join('')
  return '<table><thead><tr>' + header + '</tr></thead><tbody>' + body + '</tbody></table>'
}

function block(item) {
  if (typeof item === 'string') return '<p>' + fmt(item) + '</p>'
  if (item.editor) return lab(false)
  if (item.rows) return renderTable(item.rows)
  if (item.methods) return methodFilters()
  if (item.offline)
    return location.protocol === 'file:'
      ? ''
      : '<p><a href="./offline.html" download="The Blood Book.html">Download The Blood Book for offline use</a> · <a href="./std/offline.html" download="Blood Standard Library.html">Download the standard library reference</a>. Keep the two files in the same folder.</p>'
  return snippet(item)
}

const groups = [...new Set(methodPages.map((p) => p.method.group))]
function methodFilters() {
  return `<div class="method-filters">
    <input type="search" aria-label="Search Vec functions" placeholder="Find a name or operation">
    <select aria-label="Filter by operation"><option value="">All operations</option>${groups.map((g) => '<option>' + esc(g) + '</option>').join('')}</select>
    </div><div id="method-count" role="status"></div><div id="methods"></div>`
}
let methodQuery = ''
let methodGroup = ''
function showMethods() {
  const term = $('.method-filters input')
  const group = $('.method-filters select')
  term.value = methodQuery
  group.value = methodGroup
  function update() {
    methodQuery = term.value
    methodGroup = group.value
    const words = methodQuery
      .trim()
      .toLowerCase()
      .replace(/^(std\.)?vec\./, '')
      .split(/\s+/)
    const matches = methodPages.filter(
      ({ method: m }) =>
        (!methodGroup || methodGroup === m.group) &&
        words.every((word) =>
          (m.name + ' ' + m.group + ' ' + m.description).toLowerCase().includes(word),
        ),
    )
    const exact = matches.find((p) => p.method.name === words[0])
    const sections = groups.map((g) => {
      const list = matches.filter((p) => p.method.group === g)
      if (!list.length) return ''
      if (exact && list.includes(exact))
        list.sort((a, b) => Number(b === exact) - Number(a === exact))
      return (
        '<section><h2>' +
        esc(g) +
        '</h2>' +
        list
          .map(
            ({ slug, method: m }) =>
              '<a href="#' +
              slug +
              '"><code>' +
              esc(m.name) +
              '</code><span>' +
              fmt(m.description.split('. ')[0]).replace(/\.$/, '') +
              '</span></a>',
          )
          .join('') +
        '</section>'
      )
    })
    $('#method-count').textContent = matches.length
      ? matches.length + ' ' + (matches.length === 1 ? 'function' : 'functions') + ' · Blood 0.0.22'
      : 'No matches. Try a shorter name or choose All operations.'
    $('#methods').innerHTML = sections.join('')
  }
  term.oninput = group.onchange = update
  term.onkeydown = (e) => {
    if (e.key === 'Enter') {
      const name = term.value
        .trim()
        .toLowerCase()
        .replace(/^(std\.)?vec\./, '')
      const named = [...document.querySelectorAll('#methods a')].find(
        (a) => a.hash === '#vec-methods/' + name,
      )
      const destination = named ?? $('#methods a')
      destination?.click()
    }
  }
  update()
}

function methodPage(page) {
  const m = page.method
  const source = 'namespace tour\n\n' + m.source
  const code = snippet(listing(source, 'example.blood'))
  const how = m.browser
    ? '<p><a href="#playground/' +
      page.slug +
      '">' +
      (get('playground/' + page.slug) == null ? 'Open in playground' : 'Open saved copy') +
      '</a> and choose <strong>Test</strong> to run this example.</p>'
    : m.source.startsWith('test ')
      ? block(
          'Save this file in a [local package](#your-first-project) and run `blood test`. This function needs the full standard library.',
        )
      : block(
          'Use `blood check` to check this helper in a [local package](#your-first-project). To call it, supply an open file or socket of the indicated type.',
        )
  $('main').innerHTML = `<article class="method-page">
    <div class="folio"><a href="#vec-methods">← Vec reference</a><span>${esc(m.group)}</span></div>
    <h1>${esc(page.title)}</h1><p>${fmt(m.description)}</p>
    <div class="signature">${snippet(listing(m.signature))}</div>
    <h2>Example</h2>${code}${how}
    <div class="links"><a href="#vec-signatures">How to read a Vec signature</a><a href="https://github.com/anomalyco/blood/blob/v0.0.22/${esc(m.file)}">Source in ${esc(m.file)}</a></div>
    </article>`
}

function bookPage(p) {
  const i = pages.indexOf(p)
  const prev = pages[i - 1] ?? home
  const next = pages[i + 1] ?? home
  const sections = p.sections
    .map(
      ([heading, ...items]) =>
        '<section>' +
        (heading ? '<h2>' + fmt(heading) + '</h2>' : '') +
        items.map(block).join('') +
        '</section>',
    )
    .join('')
  $('main').innerHTML = `<article>
    <div class="folio"><a href="#start">${esc(p.chapter)}</a><span>${p.number}</span></div>
    <h1>${esc(p.title)}</h1><p>${fmt(p.intro)}</p>${sections}
    <footer><a rel="prev" href="#${prev.slug}">${esc(prev.title)}</a>
    <button id="complete"></button>
    <a rel="next" href="#${next.slug}">${esc(next.title)}</a></footer></article>`
  if (p.code) editor(p, false)
  if (p.slug === 'vec-methods') showMethods()
  const mark = $('#complete')
  function marked() {
    mark.textContent = done(p) ? '✓ Completed' : 'Mark complete'
    mark.setAttribute('aria-pressed', String(done(p)))
  }
  mark.onclick = () => {
    save(bookKey(p) + ':done', done(p) ? '0' : '1')
    marked()
    sidebar()
  }
  marked()
}
function setMenu(open) {
  const wasOpen = contentsPanel.classList.contains('show')
  contentsPanel.classList.toggle('show', open)
  contentsPanel.inert = mobile.matches && !open
  $('main').inert = open
  $('.skip').inert = open
  document.documentElement.classList.toggle('menu-open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close contents' : 'Open contents')
  if (open) {
    navigation.setAttribute('role', 'dialog')
    navigation.setAttribute('aria-modal', 'true')
    navigation.setAttribute('aria-labelledby', 'contents-title')
    revealChapter()
  } else {
    navigation.removeAttribute('role')
    navigation.removeAttribute('aria-modal')
    navigation.removeAttribute('aria-labelledby')
  }
  if (mobile.matches && (open || wasOpen)) menu.focus({ preventScroll: true })
}
function closeMenu() {
  setMenu(false)
}
mobile.addEventListener('change', () => {
  closeMenu()
  revealChapter()
})
$('.skip').onclick = () => $('main').focus()
const readingPositions = new Map()
history.scrollRestoration = 'manual'
function render(event) {
  snippets.disconnect()
  if (event) readingPositions.set(new URL(event.oldURL).hash, window.scrollY)
  window.onresize = null
  if (dialog.open) dialog.close()
  closeMenu()
  const slug = location.hash.slice(1)
  const returning =
    history.state?.bookPage === slug ||
    (current === playground && event && new URL(event.oldURL).hash === '#playground/' + slug) ||
    (current?.method && slug === 'vec-methods')
  history.replaceState({ bookPage: slug }, '')
  current = slug.startsWith('playground/') ? playground : (bySlug.get(slug) ?? home)
  document.title = current === home ? home.title : current.title + ' · ' + home.title
  sidebar()
  if (current === playground) openPlayground(slug)
  else if (current === home && slug && slug !== home.slug) {
    document.title = 'Page not found · ' + home.title
    $('main').innerHTML =
      '<article><h1>Page not found</h1><p>This address doesn’t match a page in the book. <a href="#start">Browse the chapters</a> or search for the topic by name.</p></article>'
  } else if (current === home) $('main').innerHTML = '<article>' + contents() + '</article>'
  else if (current.method) methodPage(current)
  else bookPage(current)

  document.querySelectorAll('.copy').forEach(enableCopy)
  for (const pre of document.querySelectorAll('.snippet pre')) {
    snippets.observe(pre)
    pre.onscroll = () => showOverflow(pre)
  }
  if (event) $('main').focus({ preventScroll: true })
  window.scrollTo(0, returning ? (readingPositions.get(location.hash) ?? 0) : 0)
}
const dialog = $('dialog'),
  input = $('dialog input'),
  results = $('#results')
function filter() {
  const hits = search(input.value)
  results.innerHTML =
    hits
      .map(
        (p, i) =>
          '<a class="' +
          (!i ? 'chosen' : '') +
          '" href="#' +
          p.slug +
          '">' +
          esc(p.title) +
          '<small>' +
          esc(p.chapter || home.title) +
          '</small></a>',
      )
      .join('') || '<p>No matches. Try a shorter phrase.</p>'
  results.scrollTop = 0
}
$('#search').onclick = $('#mobile-search').onclick = () => {
  closeMenu()
  input.value = ''
  filter()
  dialog.showModal()
  input.focus()
}
input.oninput = filter
$('#close').onclick = () => dialog.close()
results.onclick = (event) => {
  const link = event.target.closest('a')
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  dialog.close()
  location.hash = link.hash
}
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

menu.onclick = () => setMenu(!contentsPanel.classList.contains('show'))
navigation.addEventListener('click', (event) => {
  if (mobile.matches && event.target.closest('a')) closeMenu()
})
document.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    $(mobile.matches ? '#mobile-search' : '#search').click()
  }
  if (!contentsPanel.classList.contains('show')) return
  if (e.key === 'Escape') closeMenu()
  if (e.key === 'Tab') {
    const first = $('header .brand'),
      last = $('#state a')
    if (document.activeElement === (e.shiftKey ? first : last)) {
      e.preventDefault()
      const target = e.shiftKey ? last : first
      target.focus()
    }
  }
}
window.onhashchange = render
render()
function displayTheme(theme) {
  document.documentElement.dataset.theme = theme
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement)
    .getPropertyValue('--paper')
    .trim()
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  $('.theme span').textContent = theme === 'dark' ? 'Light mode' : 'Dark mode'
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
