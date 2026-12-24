import { home, playground, pages } from './guide.js'
import { methodPages } from './reference.js'

const book = [home, playground, ...pages]
const ignored = new Set('a an the how to what is do i my from can you in of with for'.split(' '))

function words(s) {
  return s.toLowerCase().match(/[\p{L}\d_]+|\?+|\.\.=?|->|=>/gu) ?? []
}

function entry(page) {
  const title = words(page.title).join(' ')
  const keys = words(page.keywords ?? '')
  const body = page.method ? page.method.signature : JSON.stringify(page.sections ?? '')
  const terms = new Set(words([page.chapter, page.intro, page.code, body].join(' ')))
  return { page, title, titleWords: title.split(' '), keys, terms }
}

const index = [...book, ...methodPages].map(entry)

function matchWeight({ title, titleWords, keys, terms }, word) {
  if (titleWords.includes(word)) return 12
  if (keys.includes(word)) return 8
  if (title.includes(word)) return 5
  if (keys.some((key) => key.startsWith(word))) return 4
  return terms.has(word) ? 1 : 0
}

export function search(text) {
  if (!text.trim()) return book
  const raw = words(text.replace(/^(?:std\.)?vec\./i, ''))
  const significant = raw.filter((w) => !ignored.has(w))
  const query = significant.length ? significant : raw
  if (!query.length) return []
  const phrase = raw.join(' ')
  const found = []
  for (const item of index) {
    const { page, title, keys } = item
    let score = 0
    for (const word of query) {
      const n = matchWeight(item, word)
      if (!n) {
        score = 0
        break
      }
      score += n
    }
    if (!score) continue
    if (page.chapter?.toLowerCase() === phrase && page.number?.endsWith('.1')) score += 20
    if (title === phrase || page.method?.name === phrase) score += 50
    else if (title.includes(phrase)) score += 14
    if (keys.join(' ').includes(phrase)) score += 8
    found.push({ page, score })
  }
  return found.sort((a, b) => b.score - a.score).map((hit) => hit.page)
}
