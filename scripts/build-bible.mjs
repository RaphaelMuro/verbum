import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const bookIds = [
  'gen', 'exo', 'lev', 'num', 'deu', 'jos', 'jdg', 'rut', '1sa', '2sa', '1ki', '2ki', '1ch', '2ch', 'ezr', 'neh', 'est', 'job', 'psa', 'pro', 'ecc', 'sng', 'isa', 'jer', 'lam', 'ezk', 'dan', 'hos', 'jol', 'amo', 'oba', 'jon', 'mic', 'nam', 'hab', 'zep', 'hag', 'zec', 'mal',
  'mat', 'mrk', 'luk', 'jhn', 'act', 'rom', '1co', '2co', 'gal', 'eph', 'php', 'col', '1th', '2th', '1ti', '2ti', 'tit', 'phm', 'heb', 'jas', '1pe', '2pe', '1jn', '2jn', '3jn', 'jud', 'rev',
]

const webNames = [
  'genesis', 'exodus', 'leviticus', 'numbers', 'deuteronomy', 'joshua', 'judges', 'ruth', '1samuel', '2samuel', '1kings', '2kings', '1chronicles', '2chronicles', 'ezra', 'nehemiah', 'esther', 'job', 'psalms', 'proverbs', 'ecclesiastes', 'songofsolomon', 'isaiah', 'jeremiah', 'lamentations', 'ezekiel', 'daniel', 'hosea', 'joel', 'amos', 'obadiah', 'jonah', 'micah', 'nahum', 'habakkuk', 'zephaniah', 'haggai', 'zechariah', 'malachi',
  'matthew', 'mark', 'luke', 'john', 'acts', 'romans', '1corinthians', '2corinthians', 'galatians', 'ephesians', 'philippians', 'colossians', '1thessalonians', '2thessalonians', '1timothy', '2timothy', 'titus', 'philemon', 'hebrews', 'james', '1peter', '2peter', '1john', '2john', '3john', 'jude', 'revelation',
]

const webBook = (entries) => {
  const chapters = []
  for (const entry of entries) {
    if (typeof entry.value !== 'string' || entry.chapterNumber === undefined || entry.verseNumber === undefined) continue
    const chapter = (chapters[entry.chapterNumber - 1] ??= [])
    const index = entry.verseNumber - 1
    chapter[index] = `${chapter[index] ?? ''} ${entry.value}`
  }
  return chapters.map((verses) => Array.from(verses, (verse) => verse ?? ''))
}

const sources = [
  {
    id: 'blivre',
    url: 'https://raw.githubusercontent.com/eversondeveloper/bibialivrejson/main/biblialivre.json',
    extract: (data) => data.slice(1).map((book) => book.capitulos),
  },
  {
    id: 'kjv',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json',
    extract: (data) => data.map((book) => book.chapters),
  },
  {
    id: 'web',
    url: webNames.map((name) => `https://raw.githubusercontent.com/TehShrike/world-english-bible/master/json/${name}.json`),
    extract: (data) => data.map(webBook),
  },
]

const cleanVerse = (text) =>
  text
    .replace(/\{[^}]*\}/g, '')
    .replace(/:(?=\S)/g, ': ')
    .replace(/\s+([;:.,!?])/g, '$1')
    .replace(/(\p{L})\s+-(?=\p{L})/gu, '$1-')
    .replace(/\s+/g, ' ')
    .trim()

const loadSource = async (source, cacheDir) => {
  const cachePath = join(cacheDir, `${source.id}.json`)
  if (existsSync(cachePath)) {
    return JSON.parse((await readFile(cachePath, 'utf8')).replace(/^\uFEFF/, ''))
  }
  const urls = Array.isArray(source.url) ? source.url : [source.url]
  const parts = []
  for (const url of urls) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Falha ao baixar ${url}: ${response.status}`)
    parts.push(JSON.parse((await response.text()).replace(/^\uFEFF/, '')))
  }
  const data = Array.isArray(source.url) ? parts : parts[0]
  await writeFile(cachePath, JSON.stringify(data))
  return data
}

const run = async () => {
  const cacheDir = join(process.cwd(), '.bible-cache')
  await mkdir(cacheDir, { recursive: true })
  for (const source of sources) {
    const books = source.extract(await loadSource(source, cacheDir))
    if (books.length !== bookIds.length) throw new Error(`${source.id}: esperado 66 livros, encontrado ${books.length}`)
    const outDir = join(process.cwd(), 'public', 'bible', source.id)
    await mkdir(outDir, { recursive: true })
    await Promise.all(
      books.map((chapters, index) =>
        writeFile(join(outDir, `${bookIds[index]}.json`), JSON.stringify(chapters.map((verses) => verses.map(cleanVerse)))),
      ),
    )
    process.stdout.write(`${source.id}: ${books.length} livros gerados\n`)
  }
}

run().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
})
