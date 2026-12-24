import { color, esc } from '../highlight.js'
import { execute } from '../runner.js'
import { about, detail, directory, home, listing, row } from './render.js'
import { kinds, resolve, search, topics } from './model.js'

const $ = (selector) => document.querySelector(selector)
const content = $('#content')
const query = $('#query')
const browse = $('#browse')
const theme = $('.theme')
const nav = $('#library-nav')
const clear = $('#clear')
if (
  location.protocol === 'file:' &&
  location.pathname.endsWith('/Blood%20Standard%20Library.html')
) {
  const tour = new URLSearchParams(location.search).get('from') === 'tour'
  const title = tour ? 'A Tour of Blood' : 'The Blood Book'
  $('.back').href = './' + encodeURIComponent(title) + '.html'
  $('.back span').textContent = title
}
const drafts = new Map()
const limit = 60
let selected = -1
let restoreSearchFocus = false
let revision = 0
const links = (entries) => entries.map(([key, label]) => `<a href="#${key}">${label}</a>`).join('')
$('#overview').innerHTML = links([
  ['std', 'Standard Library'],
  ['modules', 'Modules'],
  ['all', 'All items'],
  ['examples', 'Examples'],
])
$('#topics').innerHTML = links(topics.map(([key, label]) => ['topic/' + key, label]))
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('.finder kbd').textContent = 'Ctrl K'

function syncTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  theme.title = 'Switch to ' + next + ' mode'
  theme.setAttribute('aria-label', theme.title)
  $('meta[name=theme-color]').content = next === 'light' ? '#0a0506' : '#fffefa'
}
theme.onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem('blood-tour:theme', root.dataset.theme)
  } catch {}
  syncTheme()
}
syncTheme()

function menu(open) {
  browse.setAttribute('aria-expanded', String(open))
  browse.setAttribute('aria-label', open ? 'Close navigation' : 'Browse reference')
  $('#curtain').hidden = !open
  nav.classList.toggle('shown', open)
  document.body.classList.toggle('menu-open', open)
  content.inert = open
  $('.search-bar').inert = open
  if (open) (nav.querySelector('a[aria-current]') || nav.querySelector('a.back')).focus()
}
browse.onclick = () => menu(!nav.classList.contains('shown'))
$('#curtain').onclick = () => {
  menu(false)
  browse.focus()
}
matchMedia('(max-width: 850px)').addEventListener('change', () => menu(false))
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return
  menu(false)
  if (link.classList.contains('jump')) {
    event.preventDefault()
    content.focus()
  } else if (link.hash === location.hash) {
    event.preventDefault()
    scrollTo(0, 0)
    content.focus({ preventScroll: true })
  }
})

function route() {
  try {
    return decodeURIComponent(location.hash.slice(1)) || 'std'
  } catch {
    return 'std'
  }
}

function showResults(term) {
  const matches = search(term)
  const total = matches.length
  const top = matches.slice(0, limit)
  selected = -1
  query.removeAttribute('aria-activedescendant')
  const note =
    total > limit
      ? 'Showing the first ' + limit + ' of ' + total.toLocaleString('en-US') + ' matches'
      : total + ' ' + (total === 1 ? 'match' : 'matches')
  content.innerHTML =
    `<div class="eyebrow">${note}</div><h1 class="results-heading">Results for “${esc(term)}”</h1>` +
    (total
      ? '<div id="matches" role="listbox" aria-label="Search results">' +
        top.map((i) => row(i)).join('') +
        '</div>'
      : '<p>No matches. Try a shorter name, such as <a href="#search/len">len</a>, or browse <a href="#modules">all modules</a>.</p>')
  if (total > limit) {
    const more = document.createElement('button')
    more.className = 'more'
    more.textContent = 'Show more results'
    more.onclick = () => {
      const list = $('#matches')
      const index = list.childElementCount
      list.insertAdjacentHTML(
        'beforeend',
        matches
          .slice(index, index + limit)
          .map((i) => row(i))
          .join(''),
      )
      if (list.childElementCount >= total) more.remove()
      $('.eyebrow').textContent =
        'Showing ' + list.childElementCount + ' of ' + total.toLocaleString('en-US') + ' matches'
      markOptions()
    }
    content.append(more)
  }
  function markOptions() {
    content.querySelectorAll('.item-row').forEach((link, index) => {
      link.id = 'match-' + index
      link.setAttribute('role', 'option')
    })
  }
  markOptions()
  $('#announce').textContent = note
}

function selectResult(index) {
  const rows = content.querySelectorAll('#matches a')
  if (!rows.length) return
  if (rows[selected]) rows[selected].removeAttribute('aria-selected')
  selected = (index + rows.length) % rows.length
  const chosen = rows[selected]
  query.setAttribute('aria-activedescendant', chosen.id)
  chosen.setAttribute('aria-selected', 'true')
  chosen.scrollIntoView({ block: 'nearest' })
}

function list(items, local) {
  const container = $('#children')
  const name = items.every((i) => i.kind === 'fn') ? 'Functions' : 'Entries'
  const groups = [...new Set(items.map((i) => i.example?.group).filter(Boolean))]
  const categories = groups.length ? groups : [...new Set(items.map((i) => kinds[i.kind]))].sort()
  const filter = items.length > 14
  container.innerHTML = `<div class="section-top"><h2 tabindex="-1">${name}</h2><span role="status" id="number-of-items"></span></div>
    ${
      filter
        ? `<div class="controls-row"><input type="search" aria-label="Filter entries" placeholder="Filter ${name.toLowerCase()}…" spellcheck="false" autocomplete="off">
      ${categories.length > 1 ? `<select aria-label="Filter by category"><option value="">All ${groups.length ? 'groups' : 'kinds'}</option>${categories.map((k) => '<option>' + esc(k) + '</option>').join('')}</select>` : ''}
      ${items.some((i) => i.example) && items.some((i) => !i.example) ? '<label><input type="checkbox" value="example"> With examples</label>' : items.some((i) => i.runnable) && items.some((i) => !i.runnable) ? '<label><input type="checkbox" value="runnable"> Run here</label>' : ''}
    </div>`
        : ''
    }
    <div class="entries"></div><button class="more" hidden></button>`
  const term = container.querySelector('input[type=search]')
  const kind = container.querySelector('select')
  const hasExample = container.querySelector('input[type=checkbox]')
  const more = container.querySelector('.more')
  const entries = container.querySelector('.entries')
  function refresh(max = limit) {
    const q = term?.value.trim().toLowerCase() || ''
    const subset = items.filter((i) => {
      if (kind?.value && kind.value !== (groups.length ? i.example?.group : kinds[i.kind]))
        return false
      if (hasExample?.checked && !i[hasExample.value]) return false
      return !q || i.id.toLowerCase().includes(q) || i.intro.toLowerCase().includes(q)
    })
    if (q) {
      const rank = (item) =>
        item.id.toLowerCase() === q || item.short.toLowerCase() === q
          ? 0
          : item.id.toLowerCase().includes(q)
            ? 1
            : 2
      subset.sort((a, b) => rank(a) - rank(b))
    }
    const size = Math.min(max, subset.length)
    const count = subset.length.toLocaleString('en-US')
    $('#number-of-items').textContent =
      size < subset.length ? 'Showing ' + size + ' of ' + count : count
    entries.innerHTML = subset.length
      ? subset
          .slice(0, size)
          .map((i) => row(i, local))
          .join('')
      : '<p class="missing">No matching entries. Try another filter.</p>'
    more.hidden = size === subset.length
    more.textContent = 'Show ' + Math.min(limit, subset.length - size) + ' more'
    more.onclick = () => refresh(max + limit)
  }
  container.oninput = () => refresh()
  refresh()
  const jump = $('#jump-children')
  if (jump)
    jump.onclick = () => {
      container.scrollIntoView({ block: 'start' })
      container.querySelector('h2').focus({ preventScroll: true })
    }
}

async function copy(button, value) {
  const previous = button.textContent
  try {
    await navigator.clipboard.writeText(value)
    button.textContent = 'Copied'
  } catch {
    const field = document.createElement('textarea')
    field.className = 'manual-copy'
    field.value = value
    content.prepend(field)
    field.select()
    if (document.execCommand('copy')) {
      field.remove()
      button.textContent = 'Copied'
    } else {
      field.onblur = () => field.remove()
      button.textContent = 'Select and copy'
    }
  }
  $('#announce').textContent = button.textContent
  setTimeout(() => {
    button.textContent = previous
  }, 1800)
}

function bindExample(item) {
  const source = item.example.source
  const editor = $('#scratch')
  const pre = $('#example-source')
  const edit = $('#edit-example')
  const reset = $('#reset-example')
  const run = $('#run-example')
  const state = $('.test-state')
  let editing = false
  editor.value = drafts.get(item.id) ?? source
  function update() {
    revision++
    reset.hidden = editor.value === source
    if (reset.hidden) drafts.delete(item.id)
    else drafts.set(item.id, editor.value)
    pre.innerHTML = color(editor.value)
    editor.rows = Math.min(28, Math.max(6, editor.value.split('\n').length + 1))
    state.textContent = reset.hidden ? '' : 'Edited'
    state.className = 'test-state'
  }
  update()
  function toggle(on) {
    editing = on
    editor.hidden = !editing
    pre.hidden = editing
    edit.textContent = editing ? 'Done' : 'Edit'
    edit.setAttribute('aria-pressed', String(editing))
    if (editing) editor.focus({ preventScroll: true })
  }
  edit.onclick = () => toggle(!editing)
  editor.oninput = update
  editor.onkeydown = (event) => {
    if (event.key === 'Escape') {
      toggle(false)
      edit.focus()
      return
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      run?.click()
    }
  }
  reset.onclick = () => {
    editor.value = source
    update()
    toggle(false)
  }
  $('#copy-example').onclick = (event) => copy(event.currentTarget, editor.value)
  $('#download-example').onclick = () => {
    const link = document.createElement('a')
    link.download = 'example.blood'
    link.href = URL.createObjectURL(new Blob([editor.value], { type: 'text/plain;charset=utf-8' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }
  if (!run) return
  run.onclick = async () => {
    const active = ++revision
    const show = (text, mode = '') => {
      if (active !== revision) return
      state.className = 'test-state ' + mode
      state.textContent = text
    }
    run.disabled = true
    state.className = 'test-state'
    show('Starting…')
    try {
      const result = await execute(editor.value, 'test', show)
      if (!result.includes('✓')) show(result || 'No tests found.', 'failure')
      else show(result.trim(), 'pass')
    } catch (error) {
      show(error.message, 'failure')
    } finally {
      run.disabled = false
    }
  }
}

function draw(typing = false) {
  const key = route()
  const term = key.startsWith('search/') ? key.slice(7) : ''
  const current = resolve(key)
  const group = directory(key)
  query.removeAttribute('aria-activedescendant')
  if (!typing) {
    query.value = term
    if (!restoreSearchFocus && document.activeElement === query) query.blur()
    menu(false)
  }
  clear.hidden = !term
  query.setAttribute('aria-expanded', String(!!term))
  query.setAttribute('aria-controls', term ? 'matches' : 'content')
  for (const a of nav.querySelectorAll('[href^="#"]')) {
    const active = a.hash === '#' + key
    if (active) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  if (term) {
    showResults(term)
    if (!document.getElementById('matches')) {
      query.setAttribute('aria-controls', 'content')
      query.setAttribute('aria-expanded', 'false')
    }
  } else if (key === 'std') content.innerHTML = home()
  else if (key === 'about') content.innerHTML = about()
  else if (group) {
    const [title, desc, items] = group
    content.innerHTML = listing(title, desc)
    list(items, false)
  } else if (current) {
    content.innerHTML = detail(current)
    $('#copy-link').onclick = (event) => copy(event.currentTarget, location.href)
    if (current.example) bindExample(current)
    if (current.children.length) list(current.children, true)
  } else {
    content.innerHTML =
      '<h1>Unknown entry</h1><p>Try <a href="#search/' +
      esc(encodeURIComponent(key)) +
      '">searching for this name</a> or return to the <a href="#std">standard library</a>.</p>'
  }
  const title = content.querySelector('h1').textContent
  document.title = key === 'std' ? 'Blood Standard Library' : title + ' · Blood Standard Library'
  if (!typing) {
    const focus = restoreSearchFocus ? query : content
    restoreSearchFocus = false
    focus.focus({ preventScroll: true })
  }
  scrollTo(0, 0)
}

function dismissSearch(keepFocus = false) {
  if (route().startsWith('search/')) {
    restoreSearchFocus = keepFocus
    if (history.state?.beforeSearch) history.back()
    else location.hash = 'std'
  } else {
    query.value = ''
    if (!keepFocus) query.blur()
  }
}
query.oninput = () => {
  const term = query.value.trim()
  if (!term) {
    dismissSearch(true)
    return
  }
  const hash = '#search/' + encodeURIComponent(term)
  if (route().startsWith('search/')) history.replaceState(history.state, '', hash)
  else history.pushState({ beforeSearch: true }, '', hash)
  draw(true)
}
clear.onclick = () => dismissSearch(true)
query.setAttribute('role', 'combobox')
query.setAttribute('aria-autocomplete', 'list')
document.addEventListener('keydown', (event) => {
  const typing = event.target.matches('textarea,input,select')
  if (
    (event.key === '/' && !typing) ||
    ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')
  ) {
    event.preventDefault()
    menu(false)
    query.focus()
    query.select()
  } else if (event.key === 'Escape' && nav.classList.contains('shown')) {
    menu(false)
    browse.focus()
  } else if (event.target === query) {
    if (event.key === 'Escape') {
      event.preventDefault()
      dismissSearch()
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      selectResult(
        selected < 0
          ? event.key === 'ArrowUp'
            ? -1
            : 0
          : selected + (event.key === 'ArrowUp' ? -1 : 1),
      )
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      $('#match-' + Math.max(selected, 0))?.click()
    }
  } else if (!typing && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    $('#run-example')?.click()
  }
})
window.addEventListener('hashchange', () => draw())
draw()
