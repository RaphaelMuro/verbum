import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = process.cwd()

const run = async () => {
  const keyVerses = JSON.parse(await readFile(join(root, 'src/data/passages/keyVerses.json'), 'utf8'))
  const cache = new Map()
  const texts = []
  const problems = []
  for (const verse of keyVerses) {
    const [book, chapter, number] = verse.ref.split('.')
    if (!cache.has(book)) cache.set(book, JSON.parse(await readFile(join(root, 'public/bible/blivre', `${book}.json`), 'utf8')))
    const text = cache.get(book)[Number(chapter) - 1]?.[Number(number) - 1]
    if (!text) {
      problems.push(`${verse.ref}: versículo inexistente`)
      continue
    }
    if (!text.includes(verse.cloze)) problems.push(`${verse.ref}: palavra "${verse.cloze}" não encontrada`)
    texts.push({ ref: verse.ref, text })
  }
  if (problems.length > 0) throw new Error(problems.join('\n'))
  await writeFile(join(root, 'src/data/passages/keyVerseTexts.json'), `${JSON.stringify(texts, null, 2)}\n`)
  process.stdout.write(`${texts.length} versículos-chave gerados\n`)
}

run().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
})
