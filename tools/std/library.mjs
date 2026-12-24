import { readFileSync } from 'node:fs'
import catalog from '../../src/std/catalog.json'
import { examples } from '../../src/std/examples.js'

// Only extend the reference worker. Keep the book's compiler and examples unchanged.
export function referenceLibrary(library) {
  const known = new Set(library.join('\n').match(/std\.[\w.]+(?=[<(])/g))
  const declarations = []
  for (const id of examples.keys()) {
    if (known.has(id)) continue
    const row = catalog.entries[id]
    if (row?.sig.includes('= @intrinsic(')) declarations.push(row.sig + ';')
    if (row?.kind === 'const' && row.value) declarations.push(row.sig + ' = ' + row.value + ';')
  }
  return [...library, readFileSync('src/std/guest.blood', 'utf8') + '\n' + declarations.join('\n')]
}
