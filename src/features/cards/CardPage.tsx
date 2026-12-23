import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Flag, Heart, Layers, Layers3, NotebookPen, Pencil, Play, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { InfoList } from '@/components/explore/InfoList'
import { RefLink } from '@/components/explore/RefLink'
import { noteLink } from '@/components/explore/EntityActions'
import { PassageText } from '@/components/bible/PassageText'
import { ReportModal } from '@/components/flashcards/ReportModal'
import { difficultyTone, sourceLabels } from '@/components/flashcards/cardMeta'
import { useAllCards } from '@/hooks/useCatalog'
import { useFavoriteToggle } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db, describeStorageError } from '@/services/database/db'
import { addCardsToDeck, removeCardFromDeck } from '@/services/decks/decks'
import { deleteCustomCard } from '@/services/cards/customCards'
import { categoryLabels, difficultyLabels, emptyFilter } from '@/services/content/cardFilter'
import { masteryLabels, masteryOf, retentionOf } from '@/services/scheduler/scheduler'
import { formatDateTime, formatInterval, DAY_MS } from '@/utils/date'
import { formatPercent } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { Flashcard } from '@/types/content'

const DeckMembership = ({ card, open, onClose }: { card: Flashcard; open: boolean; onClose: () => void }) => {
  const decks = useLiveQuery(() => db.decks.toArray(), [], [])
  const { cards } = useAllCards()
  const { notify } = useToast()
  const toggle = async (deckId: string, member: boolean) => {
    const deck = decks.find((item) => item.id === deckId)
    if (deck === undefined) return
    try {
      if (member) await removeCardFromDeck(deck, card.id, cards)
      else await addCardsToDeck(deck.id, [card.id])
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Baralhos" description="Marque os baralhos que devem conter este cartão." size="sm">
      {decks.length === 0 ? (
        <EmptyState icon={Layers} title="Nenhum baralho" description="Crie um baralho primeiro." action={<ButtonLink to={paths.decks}>Ir para baralhos</ButtonLink>} />
      ) : (
        <ul className="space-y-1">
          {decks.map((deck) => {
            const member = deck.cardIds.includes(card.id)
            return (
              <li key={deck.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-surface-2">
                  <input type="checkbox" className="size-5 accent-[var(--color-primary)]" checked={member} onChange={() => void toggle(deck.id, member)} />
                  <span className="size-3 rounded-full" style={{ background: deck.color }} aria-hidden />
                  <span className="font-medium">{deck.name}</span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}

export const CardPage = () => {
  const { cardId = '' } = useParams()
  const id = decodeURIComponent(cardId)
  const { cardById } = useAllCards()
  const card = cardById.get(id)
  const review = useLiveQuery(() => db.reviews.get(id), [id])
  const { isFavorite, toggle } = useFavoriteToggle('card', id, card?.front ?? id)
  const start = useStartSession()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [decksOpen, setDecksOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (card === undefined) return <EmptyState icon={Layers3} title="Cartão não encontrado" action={<ButtonLink to={paths.cards}>Ver cartões</ButtonLink>} />

  const retention = review === undefined ? null : retentionOf(review)

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={categoryLabels[card.category]}
        title="Cartão"
        back={{ to: paths.cards, label: 'Cartões' }}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button icon={Play} onClick={() => start({ config: { filter: { ...emptyFilter(), cardIds: [card.id] }, kind: 'random', order: 'random', size: 1, reverse: false, title: 'Cartão avulso' } })}>
              Estudar
            </Button>
            <Button variant="secondary" icon={Heart} aria-pressed={isFavorite} className={isFavorite ? 'text-danger' : undefined} onClick={() => void toggle()}>
              {isFavorite ? 'Favorito' : 'Favoritar'}
            </Button>
            <Button variant="secondary" icon={Layers} onClick={() => setDecksOpen(true)}>
              Baralhos
            </Button>
            <ButtonLink to={noteLink('card', card.id, card.front)} variant="ghost" icon={NotebookPen}>
              Anotar
            </ButtonLink>
            {card.custom === true ? (
              <>
                <ButtonLink to={paths.editCard(card.id)} variant="ghost" icon={Pencil}>
                  Editar
                </ButtonLink>
                <Button variant="ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>
                  Excluir
                </Button>
              </>
            ) : (
              <Button variant="ghost" icon={Flag} onClick={() => setReporting(true)}>
                Relatar erro
              </Button>
            )}
          </div>
        }
      />
      <Card className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={difficultyTone[card.difficulty]}>{difficultyLabels[card.difficulty]}</Badge>
          <Badge>{sourceLabels[card.source]}</Badge>
          {card.custom === true && <Badge tone="accent">Cartão pessoal</Badge>}
          {card.tags.slice(0, 6).map((tag) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
        </div>
        <p className="text-xl leading-snug font-medium">{card.front}</p>
        <div className="rounded-xl bg-surface-2 p-4">
          <p className="text-sm font-semibold text-muted">Resposta</p>
          <p className="mt-1 text-lg font-semibold">{card.answer}</p>
          {card.detail !== undefined && <p className="mt-2 text-[0.95rem] text-muted">{card.detail}</p>}
          <RefLink refString={card.ref} className="mt-2 inline-block" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Texto bíblico" />
          <PassageText refString={card.ref} maxVerses={8} />
        </Card>
        <Card>
          <SectionTitle title="Seu histórico" />
          {review === undefined ? (
            <p className="text-sm text-muted">Você ainda não estudou este cartão.</p>
          ) : (
            <InfoList
              items={[
                { label: 'Domínio', value: masteryLabels[masteryOf(review)] },
                { label: 'Acertos', value: String(review.correct) },
                { label: 'Erros', value: String(review.wrong) },
                { label: 'Retenção', value: retention === null || review.correct + review.wrong === 0 ? null : formatPercent(retention) },
                { label: 'Intervalo atual', value: review.interval <= 0 ? 'Em aprendizagem' : formatInterval(review.interval * DAY_MS) },
                { label: 'Última revisão', value: formatDateTime(review.lastReviewed) },
                { label: 'Próxima revisão', value: formatDateTime(review.due) },
              ]}
            />
          )}
        </Card>
      </div>
      <DeckMembership card={card} open={decksOpen} onClose={() => setDecksOpen(false)} />
      <ReportModal cardId={reporting ? card.id : null} onClose={() => setReporting(false)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Excluir cartão?"
        message="O cartão pessoal e o histórico de revisão dele serão apagados deste dispositivo. Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() =>
          void deleteCustomCard(card.id)
            .then(() => {
              notify({ tone: 'success', title: 'Cartão excluído' })
              navigate(paths.cards, { replace: true })
            })
            .catch((error: unknown) => notify({ tone: 'error', title: 'Não foi possível excluir', description: describeStorageError(error) }))
        }
      />
    </div>
  )
}
