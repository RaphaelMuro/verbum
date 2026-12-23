import { books } from '@/data/books/books'
import type { BookId, CategoryId, Difficulty } from '@/types/content'
import type { CardFilter } from '@/types/progress'
import type { ChapterRef } from '@/services/plans/planEngine'

export interface PlanTemplate {
  id: string
  name: string
  goal: string
  description: string
  days: number
  cardsPerDay: number
  minutesPerDay: number
  chapters: () => ChapterRef[]
  filter?: CardFilter
  includeQuiz: boolean
}

const chapterCount = new Map(books.map((book) => [book.id, book.chapters]))

export const chaptersOf = (ids: BookId[]): ChapterRef[] =>
  ids.flatMap((book) => Array.from({ length: chapterCount.get(book) ?? 0 }, (_, index) => ({ book, chapter: index + 1 })))

export const chapterRange = (book: BookId, from: number, to: number): ChapterRef[] =>
  Array.from({ length: to - from + 1 }, (_, index) => ({ book, chapter: from + index }))

const testamentBooks = (testament: 'old' | 'new'): BookId[] => books.filter((book) => book.testament === testament).map((book) => book.id)

const filter = (categories: CategoryId[], extra: Partial<CardFilter> = {}): CardFilter => ({ testament: 'both', books: [], categories, difficulties: [] as Difficulty[], ...extra })

export const planTemplates: PlanTemplate[] = [
  { id: 'books-66', name: 'Os 66 livros em 7 dias', goal: 'Memorizar a ordem, os grupos e os temas dos 66 livros.', description: 'Cartões de livros e ordem, com revisão diária.', days: 7, cardsPerDay: 25, minutesPerDay: 15, chapters: () => [], filter: filter(['books']), includeQuiz: true },
  { id: 'bible-year', name: 'Bíblia em um ano', goal: 'Ler toda a Bíblia em 365 dias.', description: 'Cerca de 3 a 4 capítulos por dia, com cartões dos livros lidos.', days: 365, cardsPerDay: 5, minutesPerDay: 20, chapters: () => chaptersOf(books.map((book) => book.id)), filter: filter([]), includeQuiz: false },
  { id: 'bible-90', name: 'Bíblia em 90 dias', goal: 'Ler toda a Bíblia em 90 dias.', description: 'Cerca de 13 capítulos por dia. Intenso.', days: 90, cardsPerDay: 5, minutesPerDay: 60, chapters: () => chaptersOf(books.map((book) => book.id)), filter: filter([]), includeQuiz: false },
  { id: 'old-testament', name: 'Antigo Testamento', goal: 'Ler os 39 livros do Antigo Testamento.', description: '929 capítulos em 180 dias.', days: 180, cardsPerDay: 8, minutesPerDay: 20, chapters: () => chaptersOf(testamentBooks('old')), filter: filter([], { testament: 'old' }), includeQuiz: true },
  { id: 'new-testament', name: 'Novo Testamento', goal: 'Ler os 27 livros do Novo Testamento.', description: '260 capítulos em 90 dias.', days: 90, cardsPerDay: 8, minutesPerDay: 15, chapters: () => chaptersOf(testamentBooks('new')), filter: filter([], { testament: 'new' }), includeQuiz: true },
  { id: 'ot-characters', name: 'Personagens do Antigo Testamento', goal: 'Conhecer os personagens do Antigo Testamento em 30 dias.', description: 'Cartões de personagens e genealogias.', days: 30, cardsPerDay: 12, minutesPerDay: 15, chapters: () => [], filter: filter(['characters', 'genealogies', 'professions'], { testament: 'old' }), includeQuiz: true },
  { id: 'verses-100', name: '100 versículos em 90 dias', goal: 'Memorizar 100 versículos-chave.', description: 'Poucos versículos por dia, revisados com repetição espaçada.', days: 90, cardsPerDay: 4, minutesPerDay: 10, chapters: () => [], filter: filter(['verses']), includeQuiz: true },
  { id: 'genealogies', name: 'Genealogias em 14 dias', goal: 'Estudar as principais genealogias bíblicas.', description: 'Parentescos, linhagens e tribos.', days: 14, cardsPerDay: 12, minutesPerDay: 15, chapters: () => [...chapterRange('gen', 5, 5), ...chapterRange('gen', 10, 11), ...chapterRange('gen', 35, 36), ...chapterRange('rut', 4, 4), ...chapterRange('1ch', 1, 9), ...chapterRange('mat', 1, 1), ...chapterRange('luk', 3, 3)], filter: filter(['genealogies']), includeQuiz: true },
  { id: 'gospels', name: 'Os quatro Evangelhos em 30 dias', goal: 'Ler e conhecer Mateus, Marcos, Lucas e João.', description: '89 capítulos com cartões dos Evangelhos.', days: 30, cardsPerDay: 10, minutesPerDay: 20, chapters: () => chaptersOf(['mat', 'mrk', 'luk', 'jhn']), filter: filter([], { books: ['mat', 'mrk', 'luk', 'jhn'] }), includeQuiz: true },
  { id: 'second-samuel', name: 'Revisar 2 Samuel em 7 dias', goal: 'Ler 2 Samuel e fixar seus acontecimentos.', description: '24 capítulos e cartões do livro.', days: 7, cardsPerDay: 10, minutesPerDay: 20, chapters: () => chaptersOf(['2sa']), filter: filter([], { books: ['2sa'] }), includeQuiz: true },
  { id: 'kings', name: 'Reis de Israel e Judá em 21 dias', goal: 'Conhecer os reis e o reino dividido.', description: 'Leitura de 1 e 2 Reis com cartões de reis.', days: 21, cardsPerDay: 8, minutesPerDay: 20, chapters: () => chaptersOf(['1ki', '2ki']), filter: filter(['kings', 'characters'], { books: ['1sa', '2sa', '1ki', '2ki', '2ch'] }), includeQuiz: true },
  { id: 'david', name: 'Vida de Davi', goal: 'Acompanhar Davi do pastoreio ao trono.', description: '1 Samuel 16 a 1 Reis 2.', days: 21, cardsPerDay: 6, minutesPerDay: 20, chapters: () => [...chapterRange('1sa', 16, 31), ...chaptersOf(['2sa']), ...chapterRange('1ki', 1, 2)], filter: filter([], { entity: { type: 'character', id: 'davi' } }), includeQuiz: true },
  { id: 'paul', name: 'Vida de Paulo', goal: 'Acompanhar Paulo da conversão a Roma.', description: 'Atos 7:58 a 28, com cartões sobre Paulo e seus companheiros.', days: 21, cardsPerDay: 8, minutesPerDay: 20, chapters: () => chapterRange('act', 7, 28), filter: filter(['characters'], { testament: 'new', books: ['act'] }), includeQuiz: true },
  { id: 'jesus-ministry', name: 'Ministério de Jesus', goal: 'Estudar o ministério de Jesus pelos Evangelhos.', description: 'Marcos e João, com milagres e parábolas.', days: 30, cardsPerDay: 6, minutesPerDay: 20, chapters: () => chaptersOf(['mrk', 'jhn']), filter: filter(['miracles', 'parables', 'characters'], { testament: 'new' }), includeQuiz: true },
  { id: 'prophets', name: 'Estudo dos profetas', goal: 'Conhecer os profetas e suas mensagens.', description: 'Profetas menores e cartões de profetas.', days: 30, cardsPerDay: 8, minutesPerDay: 20, chapters: () => chaptersOf(books.filter((book) => book.group === 'minor-prophets').map((book) => book.id)), filter: filter(['prophets']), includeQuiz: true },
  { id: 'doctrines', name: 'Doutrinas bíblicas', goal: 'Estudar temas centrais por meio de versículos-chave.', description: 'Versículos e conexões entre os Testamentos.', days: 30, cardsPerDay: 6, minutesPerDay: 15, chapters: () => [], filter: filter(['verses', 'connections']), includeQuiz: true },
  { id: 'historical-context', name: 'Contexto histórico', goal: 'Situar os acontecimentos na história bíblica.', description: 'Cronologia, geografia e contextos.', days: 21, cardsPerDay: 10, minutesPerDay: 15, chapters: () => [], filter: filter(['chronology', 'geography', 'context']), includeQuiz: true },
  { id: 'bible-school', name: 'Preparação para escola bíblica', goal: 'Revisar fundamentos para ensinar com segurança.', description: 'Conteúdos de nível iniciante e intermediário de todas as categorias.', days: 28, cardsPerDay: 10, minutesPerDay: 20, chapters: () => [], filter: { ...filter([]), difficulties: ['beginner', 'intermediate'] }, includeQuiz: true },
]
