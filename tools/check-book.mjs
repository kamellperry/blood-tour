import assert from 'node:assert/strict'
import { writeFileSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { gettingStarted, functions } from '../src/book.js'
import { bookWorkspace, prepareProject } from './book-workspace.mjs'

const workspace = bookWorkspace()
const bin = process.env.BLOOD_BIN || 'blood'
const env = { ...process.env, BLOOD_DB: '', BLOOD_CACHE_DIR: workspace.cache, BLOOD_DAEMON: '0' }
function command(cwd, args, { fail, input, output } = {}) {
  const result = Bun.spawnSync(args, {
    cwd,
    env,
    // A child still using the workspace keeps its lock if the checker is interrupted.
    stdio: [input ? Buffer.from(input) : 'ignore', 'pipe', 'pipe', workspace.lock],
    timeout: 30000,
  })
  const text = result.stdout.toString().trimEnd()
  const diagnostic = text + '\n' + result.stderr.toString()
  if (fail) {
    assert.notEqual(result.exitCode, 0, args.join(' '))
    assert.match(diagnostic, fail)
  } else assert.equal(result.exitCode, 0, args.join(' ') + '\n' + diagnostic)
  if (output != null) assert.equal(text, output)
  return text
}
function scaffold(name, ...flags) {
  const dir = prepareProject(workspace, name)
  command(dirname(dir), [bin, 'new', basename(dir), ...flags])
  return dir
}
function project(name) {
  const dir = scaffold(name)
  const file = (name, text) => writeFileSync(join(dir, name), text + '\n')
  const read = (name) => readFileSync(join(dir, name), 'utf8')
  const blood = (args, options) => command(dir, [bin, ...args.split(' ')], options)
  const main = (text) => file('main.blood', text)
  return { dir, file, read, main, blood }
}
function files(page) {
  return page.sections.flatMap(([, ...blocks]) => blocks.filter((b) => b.file))
}
const timer = project('timer')
for (const { file, lines } of files(gettingStarted.find((p) => p.slug === 'your-first-project'))) {
  assert.equal(timer.read(file).trimEnd(), lines.join('\n'))
}
timer.blood('run', { output: 'hello from timer' })
timer.main(timer.read('main.blood').replace('hello from timer', 'Ready'))
timer.blood('test', { fail: /greets/ })
timer.main(timer.read('main.blood').replace('hello from timer', 'Ready'))
timer.blood('test')
timer.blood('build -o countdown')
command(timer.dir, ['./countdown'], { output: 'Ready' })
const sample = functions.find((p) => p.slug === 'writing-your-first-test')
const [test, fix, boundary] = sample.sections
  .flat()
  .filter((b) => b.lines)
  .map((b) => b.lines.join('\n'))
timer.main(sample.code)
timer.blood('test')
timer.main(sample.code + '\n' + test)
timer.blood('test', { fail: /two full minutes/ })
timer.main(timer.read('main.blood').replace(/priv fn duration[^]*?\n}/, fix))
timer.blood('test')
timer.blood('run', { output: '2m 5s' })
const fixed = timer.read('main.blood')
const offByOne = fixed.replace('seconds / 60', 'seconds / 61')
timer.main(offByOne)
timer.blood('test')
timer.main(offByOne + '\n' + boundary)
timer.blood('test', { fail: /exactly one minute/ })
timer.main(fixed + '\n' + boundary)
timer.blood('test')
for (const slug of ['multiple-files', 'namespaces']) {
  const page = functions.find((p) => p.slug === slug)
  for (const { file, lines } of files(page)) timer.file(file, lines.join('\n'))
  if (slug === 'multiple-files') {
    const original = timer.read('main.blood')
    assert.ok(original.includes(boundary))
    timer.main(original.replace(boundary, ''))
    timer.file('display_tests.blood', 'namespace timer\n\n' + boundary)
    assert.match(timer.blood('test --list'), /exactly one minute/)
    timer.blood('test')
    timer.file('display_tests.blood', 'namespace timer')
    timer.main(original.trimEnd())
  }
  if (slug === 'namespaces') {
    const text = timer.read('display.blood')
    timer.file('display.blood', text.replace('pub fn', 'priv fn'))
    timer.blood('check', { fail: /priv/ })
    timer.file('display.blood', text)
  }
  timer.blood('check')
  timer.blood('test')
  timer.blood('run', { output: '2m 5s' })
}
console.log('Generated starter, failing tests, fixes, split files and namespace visibility passed')

import { terminal } from '../src/terminal.js'
function installFiles(project, page) {
  for (const { file, lines } of files(page)) project.file(file, lines.join('\n'))
}
installFiles(timer, terminal[0])
timer.blood('test')
timer.blood('run -- 125', { output: '2m 5s' })
timer.blood('build -o countdown')
command(timer.dir, ['./countdown', '12s'], { fail: /whole number/ })
command(timer.dir, ['./countdown'], { fail: /Usage/ })
command(timer.dir, ['./countdown', '3601'], { fail: /3600/ })
const parts = terminal[1].sections
  .flat()
  .filter((b) => b.language === 'blood')
  .map((b) => b.lines.join('\n'))
timer.file('clock.blood', parts[0])
timer.blood('test', { fail: /remaining/ })
timer.file('clock.blood', parts.slice(0, 2).join('\n\n'))
timer.blood('test')
timer.file('clock.blood', parts.slice(0, 3).join('\n\n'))
timer.main(parts[3])
timer.blood('check')
timer.blood('test')
timer.blood('build -o countdown')
const time = command(timer.dir, ['./countdown', '2'])
assert.match(time, /0m 2s +\r0m 1s +\r0m 0s +\r?\nDone/)
assert.match(command(timer.dir, ['./countdown', '0']), /0m 0s +\r?\nDone/)
console.log('Arguments, fake-clock tests and live countdown passed')
const notes = project('notes')
installFiles(notes, terminal[2])
notes.file('note.txt', 'Hello')
writeFileSync(join(notes.dir, 'binary.dat'), Buffer.from([255]))
notes.blood('run -- note.txt', { output: 'Read 6 bytes' })
notes.blood('run -- missing.txt', { fail: /Could not read/ })
notes.blood('run -- binary.dat', { fail: /Expected UTF-8/ })
const [loop, write] = terminal[2].sections
  .slice(1)
  .map((part) => part.find((b) => b.language === 'blood').lines.join('\n    '))
notes.main(notes.read('main.blood').replace(/    std.sys.Stdio.write_out.*/, () => '    ' + loop))
notes.file('lines.txt', 'one\ntwo')
notes.blood('run -- lines.txt', { output: 'Read: one\nRead: two' })
notes.main(
  notes.read('main.blood').replace('    for line', () => '    ' + write + '\n    for line'),
)
notes.blood('run -- note.txt')
assert.equal(notes.read('copy.txt'), 'Hello\n')
const count = project('count')
installFiles(count, terminal[3])
count.blood('build -o count-lines')
for (const [input, n] of [
  ['first\nsecond\n', 2],
  ['first\nsecond', 1],
  ['hello\n'.repeat(20000), 20000],
]) {
  command(count.dir, ['./count-lines'], { input, output: n + ' newlines' })
}
console.log('Text, malformed bytes, missing file, file copy and piped input passed')

import { screen } from '../src/screen.js'
const display = project('screen')
installFiles(display, screen[1])
display.blood('test')
display.blood('build -o picture')
const frames = command(display.dir, ['./picture'])
assert.equal(frames.split('\x1b[2A').length, 6)
assert.ok(frames.startsWith('#..\n+++\n'))
const rolls = project('rolls')
installFiles(rolls, screen[3])
rolls.blood('test')
const roll = rolls.blood('run')
assert.match(roll, /^[1-6](\n[1-6]){5}$/)
assert.equal(rolls.blood('run'), roll)
const keys = project('keys')
installFiles(keys, screen[2])
keys.blood('test')
keys.blood('build -o keys')
const size = screen[2].sections
  .at(-1)
  .find((b) => b.lines)
  .lines.join('\n        ')
keys.main(
  keys.read('main.blood').replace(/std.sys.Stdio.write_out\(".*q to quit.*\)\?/, () => size),
)
keys.blood('build -o size')
console.log('Redraw, random rolls, keyboard tests and terminal size build passed')
console.log('Interactive checks in', keys.dir)

import { concurrency } from '../src/advanced.js'
import { packages } from '../src/setup.js'
const jobs = project('jobs')
installFiles(
  jobs,
  concurrency.find((page) => page.slug === 'task-scope'),
)
jobs.blood('run', { output: '37' })
const tools = scaffold('tools', '--workspace')
scaffold('tools/clocklib', '--lib')
scaffold('tools/app')
for (const { file, lines } of files(packages[0])) {
  writeFileSync(join(tools, file), lines.join('\n') + '\n')
}
command(join(tools, 'app'), [bin, 'pkg', 'add', '../clocklib'])
command(join(tools, 'app'), [bin, 'pkg', 'why', 'clocklib'])
command(tools, [bin, 'check'])
command(tools, [bin, 'test'])
command(tools, [bin, 'run', 'app.main'], { output: 'hello from clocklib' })
console.log('Task scope and local workspace with an application and library passed')
