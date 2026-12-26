import { dlopen } from 'bun:ffi'
import {
  closeSync,
  constants,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'

const libc = { darwin: '/usr/lib/libSystem.B.dylib', linux: 'libc.so.6' }[process.platform]
let library
const LOCK_EX = 2
const LOCK_NB = 4
const maxGiB = 1.5
const starter = ['.gitignore', '.gitattributes', 'AGENTS.md', 'package.blood', 'main.blood']
const outputs = {
  timer: ['clock.blood', 'display.blood', 'display_tests.blood', 'countdown'],
  notes: ['note.txt', 'binary.dat', 'lines.txt', 'copy.txt'],
  count: ['count-lines'],
  screen: ['draw.blood', 'picture'],
  keys: ['keys', 'size'],
  tools: ['workspace.blood', 'package.lock'],
  'tools/clocklib': ['lib.blood'],
}

function directory(path) {
  mkdirSync(path, { recursive: true, mode: 0o700 })
  if (!lstatSync(path).isDirectory()) throw Error('Expected a directory at ' + path)
  return path
}

export function bookWorkspace(cwd = process.cwd()) {
  if (!libc) throw Error('The book checker requires macOS or Linux with glibc.')
  library ??= dlopen(libc, { flock: { args: ['i32', 'i32'], returns: 'i32' } })
  const base = directory(resolve(cwd, '.build/check-book'))
  for (const name of ['1', '2']) {
    const slot = directory(join(base, name))
    const lock = openSync(slot, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
    if (library.symbols.flock(lock, LOCK_EX | LOCK_NB) !== 0) {
      closeSync(lock)
      continue
    }
    try {
      const root = directory(join(slot, 'projects'))
      const previous = directory(join(slot, 'previous'))
      // Blood 0.0.23 refuses stores inside a Git checkout.
      const baseCache = process.env.BLOOD_CACHE_DIR ||
        join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'blood')
      const cache = resolve(baseCache, 'check-book', Bun.SHA256.hash(slot, 'hex').slice(0, 16))
      return { root, previous, lock, slot, cache }
    } catch (error) {
      closeSync(lock)
      throw error
    }
  }
  throw Error('Cannot lock either book workspace. Wait for a running check to finish and retry.')
}

function checkSize(slot, cache) {
  const paths = [slot]
  if (lstatSync(cache, { throwIfNoEntry: false })) paths.push(cache)
  const size = Bun.spawnSync(['du', '-skc', ...paths])
  const used = Number.parseInt(size.stdout.toString().trimEnd().split('\n').at(-1), 10)
  if (!size.success || !Number.isFinite(used)) throw Error('Cannot measure ' + paths.join(' and '))
  if (used >= maxGiB * 1024 ** 2) {
    throw Error(`Book check reached ${maxGiB} GiB. Inspect ${paths.join(' and ')} before retrying.`)
  }
}

// Blood accepts a warm .blood store but refuses to create a starter over its old files.
export function prepareProject({ slot, root, previous, cache }, name) {
  checkSize(slot, cache)
  const dir = join(root, name)
  const current = lstatSync(dir, { throwIfNoEntry: false })
  if (!current) return dir
  if (!current.isDirectory()) throw Error('Expected a project directory at ' + dir)
  const archive = directory(join(previous, name))
  const allowed = new Set([...starter, ...(outputs[name] ?? [])])
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name === '.blood') continue
    if (entry.isDirectory() && name === 'tools' && ['app', 'clocklib'].includes(entry.name)) continue
    const path = join(dir, entry.name)
    if (!entry.isFile() || !allowed.has(entry.name)) {
      throw Error('Unexpected entry in book workspace: ' + path)
    }
    const bytes = readFileSync(path)
    const target = join(archive, entry.name + '.' + Bun.SHA256.hash(bytes, 'hex'))
    const existing = lstatSync(target, { throwIfNoEntry: false })
    if (existing && (!existing.isFile() || !readFileSync(target).equals(bytes))) {
      throw Error('Conflicting book check output: ' + target)
    }
    files.push([path, target])
  }
  for (const [path, target] of files) renameSync(path, target)
  return dir
}
