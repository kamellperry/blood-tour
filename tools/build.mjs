import catalog from '../src/std/catalog.json'
import { lessons } from '../src/lessons.js'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
const cwd = resolve('.build/tour')
await mkdir(cwd, { recursive: true })

const compiler = process.env.BLOOD_BIN || 'blood'
const version = Bun.spawnSync([compiler, '--version']).stdout.toString()
if (!version.startsWith('blood ' + catalog.version + ' '))
  throw Error('Use Blood ' + catalog.version + ' to rebuild the book.')
const modules = {}
for (const lesson of lessons) {
  const [, name] = /^namespace ([\w.]+)/.exec(lesson.code)
  await Bun.write(cwd + '/package.blood', `Package { name: "${name}", entry: "${name}.main" }\n`)
  await Bun.write(cwd + '/main.blood', lesson.code)
  const cmd = [compiler, 'build', '--target', 'wasm32-wasip1', '-o', 'program.wasm']
  const result = Bun.spawnSync(cmd, { cwd })
  if (result.exitCode !== 0) {
    console.error(lesson.title, result.stderr.toString().slice(0, 600))
    continue
  }
  const binary = await Bun.file(cwd + '/program.wasm').bytes()
  const module = new WebAssembly.Module(binary)
  const imports = WebAssembly.Module.imports(module).map((i) => i.name)
  console.log(lesson.title, binary.length, imports.join(' '))
  modules[lesson.code] = Buffer.from(binary).toString('base64')
}
if (Object.keys(modules).length !== lessons.length) throw Error('Some examples failed to compile')
await Bun.write(
  'src/programs.js',
  'export const compilerVersion = ' + JSON.stringify(catalog.version) + '\n' +
    'export const programs = ' + JSON.stringify(modules, null, 2) + '\n',
)
