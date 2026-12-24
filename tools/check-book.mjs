import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { gettingStarted, functions } from '../src/book.js'

mkdirSync('.build', { recursive: true })
const root = mkdtempSync(resolve('.build/readthrough-'))
const bin = process.env.BLOOD_BIN || 'blood'
function command(cwd, args, { fail, input, output } = {}) {
  const result = Bun.spawnSync(args, {
    cwd,
    stdin: input ? Buffer.from(input) : 'ignore',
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
function project(name) {
  command(root, [bin, 'new', name])
  const dir = join(root, name)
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
const [test, fix] = sample.sections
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
for (const slug of ['multiple-files', 'namespaces']) {
  const page = functions.find((p) => p.slug === slug)
  for (const { file, lines } of files(page)) timer.file(file, lines.join('\n'))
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
notes.main(
  notes
    .read('main.blood')
    .replace(
      '    std.sys.Stdio.write_out',
      '    std.sys.write_text("copy.txt", text)?\n    std.sys.Stdio.write_out',
    ),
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
