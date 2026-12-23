import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSettings } from '@/app/SettingsProvider'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { Disclosure } from '@/components/ui/Disclosure'
import { LinkList, LinkRows, type LinkListItem } from '@/components/ui/LinkList'
import { Modal } from '@/components/ui/Modal'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { SessionConfigurator } from '@/components/study/SessionConfigurator'
import { defaultScopeKinds, type PracticeScope } from '@/components/practice/practiceScope'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { useFavoriteCardIds, useReviewMap } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { countAvailable } from '@/services/session/sessionBuilder'
import { favoritesSession, mistakesSession, randomSession } from '@/services/session/sessionPresets'
import { emptyFilter, readBooksScope } from '@/services/content/cardFilter'
import { db } from '@/services/database/db'
import { paths } from '@/routes/paths'
import { createId } from '@/utils/text'
import type { SessionConfig } from '@/types/progress'
import type { CategoryId } from '@/types/content'
import type { QuizKind } from '@/services/quiz/quizTypes'

type Format = 'cards' | 'quiz'

const subjects: Array<{ label: string; categories: CategoryId[] }> = [
  { label: 'Tudo misturado', categories: [] },
  { label: 'Livros da Bíblia', categories: ['books'] },
  { label: 'Personagens', categories: ['characters'] },
  { label: 'Versículos', categories: ['verses'] },
  { label: 'Genealogias', categories: ['genealogies'] },
  { label: 'Curiosidades', categories: ['curiosities', 'treasures'] },
]

const quizPath = (kinds: QuizKind[]): string => `${paths.quiz}?tipos=${kinds.join(',')}&n=10`

export const StudyHubPage = () => {
  const { settings } = useSettings()
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const favorites = useFavoriteCardIds()
  const start = useStartSession()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [format, setFormat] = useState<Format>('cards')
  const [config, setConfig] = useState<SessionConfig>(() => ({
    filter: { ...emptyFilter(), difficulties: settings.defaultDifficulty === 'mixed' ? [] : [settings.defaultDifficulty] },
    kind: 'mixed',
    order: 'priority',
    size: settings.sessionSize,
    reverse: false,
  }))
  const [saveOpen, setSaveOpen] = useState(false)
  const [deckName, setDeckName] = useState('')

  const available = useMemo(
    () => (reviews === undefined ? null : countAvailable({ cards, reviews, favorites, config, now: Date.now(), bookOrder: () => 0, readBooks: readBooksScope(settings.readBooks, settings.onlyReadBooks) })),
    [reviews, cards, favorites, config, settings.readBooks, settings.onlyReadBooks],
  )

  const study = (label: string, categories: CategoryId[]) => {
    const filter = { ...emptyFilter(), categories }
    if (format === 'cards') {
      start({ config: { filter, kind: 'mixed', order: 'random', size: settings.sessionSize, reverse: false, title: label } })
      return
    }
    if (categories.length === 0) {
      navigate(quizPath(['multiple-choice']))
      return
    }
    const scope: PracticeScope = { title: label, filter, kinds: defaultScopeKinds }
    navigate(paths.quiz, { state: { scope } })
  }

  const practiceModes: LinkListItem[] = [
    { label: 'Rever meus erros', onSelect: () => start({ config: mistakesSession(settings.sessionSize) }) },
    { label: 'Favoritos', onSelect: () => start({ config: favoritesSession(settings.sessionSize) }) },
    { label: 'Complete o versículo', onSelect: () => navigate(quizPath(['complete-verse'])) },
    { label: 'Descubra o personagem', onSelect: () => navigate(quizPath(['clues', 'who-am-i', 'secondary-characters'])) },
  ]

  const otherModes: LinkListItem[] = [
    { label: 'Verdadeiro ou falso', onSelect: () => navigate(quizPath(['true-false'])) },
    { label: 'Digitar a resposta', onSelect: () => navigate(quizPath(['typing'])) },
    { label: 'Associar', onSelect: () => navigate(quizPath(['match-professions', 'match-prophecies', 'kinship'])) },
    { label: 'Colocar em ordem', onSelect: () => navigate(quizPath(['order-books', 'order-events'])) },
    { label: 'Montar um quiz', to: paths.quiz },
    { label: 'Simulado', to: paths.exam },
    { label: 'Os 66 livros em ordem', onSelect: () => start({ config: { filter: emptyFilter(), kind: 'random', order: 'sequential', size: 66, reverse: false, title: 'Os 66 livros' }, cardIds: catalog.books.map((book) => `book-order-${book.id}`) }) },
    { label: 'Modo reverso', onSelect: () => start({ config: { ...randomSession(settings.sessionSize), reverse: true, title: 'Modo reverso' } }) },
  ]

  const saveDeck = async () => {
    const name = deckName.trim()
    if (name === '') return
    const now = Date.now()
    const id = createId('deck')
    await db.decks.put({ id, name, description: 'Criado a partir de uma configuração de estudo.', color: '#B89A61', icon: 'layers', cardIds: [], filter: config.filter, favorite: false, createdAt: now, updatedAt: now })
    setSaveOpen(false)
    setDeckName('')
    notify({ tone: 'success', title: 'Baralho criado', description: name })
    navigate(paths.deck(id))
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Estudar" />
      <Segmented
        label="Formato"
        className="mb-4"
        value={format}
        onChange={setFormat}
        options={[
          { value: 'cards', label: 'Flashcards' },
          { value: 'quiz', label: 'Marcar X' },
        ]}
      />
      <LinkRows items={subjects.map(({ label, categories }) => ({ label, onSelect: () => study(label, categories) }))} />
      <div className="mt-10 space-y-10">
        <LinkList title="Praticar" items={practiceModes} />
        <LinkList
          title="Organizar"
          items={[
            { label: 'Planos de estudo', to: paths.plans },
            { label: 'Baralhos', to: paths.decks },
          ]}
        />
      </div>
      <div className="mt-10 border-t border-line">
        <Disclosure title="Outros jogos">
          <LinkRows items={otherModes} />
        </Disclosure>
        <Disclosure title="Montar minha sessão">
          <SessionConfigurator value={config} onChange={setConfig} available={available} />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => start({ config: { ...config, title: 'Sessão personalizada' } })} disabled={available === 0}>
              Começar
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setSaveOpen(true)}>
              Salvar como baralho
            </Button>
          </div>
        </Disclosure>
      </div>
      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Salvar como baralho"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSaveOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void saveDeck()} disabled={deckName.trim() === ''}>
              Salvar
            </Button>
          </>
        }
      >
        <TextField label="Nome do baralho" value={deckName} onChange={(event) => setDeckName(event.target.value)} placeholder="Ex.: Profetas menores" data-autofocus />
      </Modal>
    </div>
  )
}
