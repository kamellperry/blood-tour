import { expect, test } from 'bun:test'
import { closeSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { bookWorkspace, prepareProject } from '../tools/book-workspace.mjs'

const checker = resolve(import.meta.dir, '../tools/check-book.mjs')
const workspaceTest = test.skipIf(!['darwin', 'linux'].includes(process.platform))

function check(cwd) {
  return Bun.spawnSync([process.execPath, checker], {
    cwd,
    env: { ...process.env, BLOOD_BIN: '/usr/bin/false' },
  })
}

workspaceTest('a failed book check does not allocate a new build tree on retry', () => {
  const cwd = resolve('.build/check-book-test')
  mkdirSync(cwd, { recursive: true })
  function failAtFirstCommand() {
    const result = check(cwd)
    expect(result.exitCode).not.toBe(0)
    expect(result.stderr.toString()).toContain('/usr/bin/false new timer')
    return readdirSync(resolve(cwd, '.build'), { recursive: true }).sort()
  }
  const first = failAtFirstCommand()
  expect(failAtFirstCommand()).toEqual(first)
})

workspaceTest('project setup leaves a warm store in place and refuses unfamiliar entries', () => {
  const workspace = bookWorkspace(resolve('.build/check-book-store-test'))
  try {
    const store = resolve(workspace.root, 'timer/.blood/marker')
    const foreign = resolve(workspace.root, 'notes/unrelated')
    mkdirSync(store, { recursive: true })
    mkdirSync(foreign, { recursive: true })
    const original = statSync(store).ino
    expect(prepareProject(workspace, 'timer')).toBe(resolve(workspace.root, 'timer'))
    expect(statSync(store).ino).toBe(original)
    expect(() => prepareProject(workspace, 'notes')).toThrow('Unexpected entry')
    expect(statSync(foreign).isDirectory()).toBe(true)
  } finally {
    closeSync(workspace.lock)
  }
})

workspaceTest('a live child keeps its slot until it exits and another check uses a separate slot', async () => {
  const cwd = resolve('.build/check-book-overlap-test')
  const first = bookWorkspace(cwd)
  const second = bookWorkspace(cwd)
  const child = Bun.spawn([process.execPath, '-e', 'await Bun.stdin.text()'], {
    stdio: ['pipe', 'ignore', 'ignore', first.lock],
  })
  closeSync(first.lock)
  try {
    expect(first.root).not.toBe(second.root)
    expect(first.cache).not.toBe(second.cache)
    const busy = check(cwd)
    expect(busy.exitCode).not.toBe(0)
    expect(busy.stderr.toString()).toContain('Cannot lock either book workspace')
    child.stdin.end()
    expect(await child.exited).toBe(0)
    expect(check(cwd).stderr.toString()).toContain('/usr/bin/false new timer')
    const next = bookWorkspace(cwd)
    closeSync(next.lock)
    expect(next.root).toBe(first.root)
    expect(next.cache).toBe(first.cache)
  } finally {
    closeSync(second.lock)
    if (child.exitCode === null) child.stdin.end()
  }
})
