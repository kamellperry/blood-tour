import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The CLI names the file but does not expose declaration positions. Add an anchor only
// when the public name, parent, declaration kind and release file all agree.
export function locate(root, entries) {
  const files = new Set(Object.values(entries).map((entry) => entry.file))
  let linked = 0
  for (const file of files) {
    const source = readFileSync(join(root, file), 'utf8').replaceAll('r#', '')
    let namespace
    let container
    const record = (id, kind, index) => {
      const item = entries[id]
      if (item?.kind !== kind || item.file !== file) return
      if (item.line) throw Error('Duplicate source match for ' + id)
      item.line = index + 1
      linked++
    }
    for (const [index, line] of source.split('\n').entries()) {
      if (line.startsWith('namespace ')) namespace = line.match(/^namespace\s+([\w.]+)/)?.[1]
      if (line.startsWith('}')) container = null
      if (container) {
        const nested = line.match(/^\s+(?:pub )?fn (\w+)/)
        if (nested) record(container + '.' + nested[1], 'fn', index)
      }
      const head = line.match(
        /^(?:@\w+(?:\([^)]*\))?\s+)*(?:pub )?(?:(?:linear|shareable|extern|unsafe) )*(fn|struct|const|enum|trait|service|layer|refined|bundle|type)\s+([\w.]+)/,
      )
      if (!head) continue
      const [, kind, name] = head
      const id = name.startsWith('std.') ? name : namespace + '.' + name
      record(
        id,
        kind === 'type' ? 'refined' : kind === 'layer' && /\s=\s*\{/.test(line) ? 'bundle' : kind,
        index,
      )
      container = kind === 'service' || kind === 'trait' ? id : null
    }
  }
  return linked
}
