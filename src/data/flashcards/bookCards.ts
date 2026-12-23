import { bookGroupLabels, books, testamentLabels } from '@/data/books/books'
import type { Book, BookGroup, Difficulty, Flashcard } from '@/types/content'
import { makeCard, ordinal } from '@/data/flashcards/helpers'

const orderDifficulty = (book: Book): Difficulty => {
  if (book.order <= 5 || book.order === 39 || book.order === 40 || book.order >= 64) return 'intermediate'
  return book.order <= 44 ? 'advanced' : 'expert'
}

const listNames = (names: string[]): string => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`)

const groupCards = (): Flashcard[] =>
  (Object.keys(bookGroupLabels) as BookGroup[]).map((group) => {
    const members = books.filter((book) => book.group === group)
    const first = members[0]
    if (!first) throw new Error(`Grupo vazio: ${group}`)
    return makeCard({
      id: `book-group-list-${group}`,
      front: `Quais livros formam o grupo “${bookGroupLabels[group]}”, na ordem bíblica?`,
      answer: listNames(members.map((book) => book.name)),
      detail: `${members.length} ${members.length === 1 ? 'livro' : 'livros'}.`,
      ref: first.id,
      category: 'books',
      subcategory: 'grupos',
      difficulty: members.length > 6 ? 'advanced' : 'intermediate',
      tags: ['ordem dos livros', bookGroupLabels[group]],
      pool: 'free',
    })
  })

export const buildBookCards = (): Flashcard[] => {
  const cards: Flashcard[] = []
  books.forEach((book, index) => {
    const previous = books[index - 1]
    const next = books[index + 1]
    const tags = [book.name, 'livros da Bíblia']
    const entity = { type: 'book' as const, id: book.id }
    cards.push(
      makeCard({ id: `book-order-${book.id}`, front: `Qual é o ${ordinal(book.order)} livro da Bíblia (cânon protestante)?`, answer: book.name, ref: book.id, category: 'books', subcategory: 'ordem', difficulty: orderDifficulty(book), tags, pool: 'book', entity, reversible: true }),
      makeCard({ id: `book-position-${book.id}`, front: `Qual é a posição de ${book.name} na ordem dos 66 livros?`, answer: `${ordinal(book.order)} livro`, ref: book.id, category: 'books', subcategory: 'ordem', difficulty: orderDifficulty(book), tags, pool: 'number', entity }),
      makeCard({ id: `book-chapters-${book.id}`, front: `Quantos capítulos tem o livro de ${book.name}?`, answer: `${book.chapters} ${book.chapters === 1 ? 'capítulo' : 'capítulos'}`, ref: book.id, category: 'books', subcategory: 'capitulos', difficulty: book.chapters === 1 || book.chapters === 150 ? 'intermediate' : 'advanced', tags, pool: 'number', entity }),
      makeCard({ id: `book-testament-${book.id}`, front: `${book.name} pertence a qual Testamento?`, answer: testamentLabels[book.testament], ref: book.id, category: 'books', subcategory: 'testamento', difficulty: 'beginner', tags, pool: 'testament', entity }),
      makeCard({ id: `book-group-${book.id}`, front: `Em qual grupo literário ${book.name} é classificado?`, answer: bookGroupLabels[book.group], ref: book.id, category: 'books', subcategory: 'categoria', difficulty: 'intermediate', tags, pool: 'book-group', entity }),
      makeCard({ id: `book-theme-${book.id}`, front: `Qual é o tema central de ${book.name}?`, answer: book.theme, detail: book.summary, ref: book.id, category: 'books', subcategory: 'tema', difficulty: 'intermediate', tags, pool: 'summary', entity }),
      makeCard({ id: `book-author-${book.id}`, front: `Qual autoria é atribuída ao livro de ${book.name}?`, answer: book.authorship.text, detail: book.authorshipNote, ref: book.authorship.ref ?? book.id, category: 'books', subcategory: 'autoria', difficulty: 'advanced', tags, pool: 'free', entity, source: book.authorship.kind ?? 'tradition' }),
    )
    if (next) {
      cards.push(makeCard({ id: `book-next-${book.id}`, front: `Qual livro vem depois de ${book.name}?`, answer: next.name, ref: next.id, category: 'books', subcategory: 'sequencia', difficulty: book.group === 'minor-prophets' || book.group === 'pauline' || book.group === 'general' ? 'advanced' : 'intermediate', tags, pool: 'book', entity }))
    }
    if (previous) {
      cards.push(makeCard({ id: `book-prev-${book.id}`, front: `Qual livro vem antes de ${book.name}?`, answer: previous.name, ref: previous.id, category: 'books', subcategory: 'sequencia', difficulty: book.group === 'minor-prophets' || book.group === 'pauline' || book.group === 'general' ? 'advanced' : 'intermediate', tags, pool: 'book', entity }))
    }
  })
  cards.push(
    makeCard({ id: 'book-last-ot', front: 'Qual é o último livro do Antigo Testamento?', answer: 'Malaquias', ref: 'mal', category: 'books', subcategory: 'ordem', difficulty: 'beginner', tags: ['Malaquias'], pool: 'book' }),
    makeCard({ id: 'book-first-nt', front: 'Qual é o primeiro livro do Novo Testamento?', answer: 'Mateus', ref: 'mat', category: 'books', subcategory: 'ordem', difficulty: 'beginner', tags: ['Mateus'], pool: 'book' }),
    makeCard({ id: 'book-count-ot', front: 'Quantos livros tem o Antigo Testamento no cânon protestante?', answer: '39 livros', ref: 'gen', category: 'books', subcategory: 'ordem', difficulty: 'beginner', tags: ['cânon'], pool: 'number' }),
    makeCard({ id: 'book-count-nt', front: 'Quantos livros tem o Novo Testamento?', answer: '27 livros', ref: 'mat', category: 'books', subcategory: 'ordem', difficulty: 'beginner', tags: ['cânon'], pool: 'number' }),
    makeCard({ id: 'book-longest', front: 'Qual livro da Bíblia tem mais capítulos?', answer: 'Salmos, com 150', ref: 'psa', category: 'books', subcategory: 'capitulos', difficulty: 'beginner', tags: ['Salmos'], pool: 'book' }),
    ...groupCards(),
  )
  return cards
}
