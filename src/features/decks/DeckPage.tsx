import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Copy, Heart, Layers, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { SearchInput } from '@/components/ui/Field'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { CardRow } from '@/components/cards/CardRow'
import { CardPickerModal } from '@/components/cards/CardPickerModal'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { useReviewMap } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db, describeStorageError } from '@/services/database/db'
import { addCardsToDeck, deckSession, deleteDeck, duplicateDeck, removeCardFromDeck, resolveDeckCards, updateDeck } from '@/services/decks/decks'
import { describeFilter } from '@/services/content/cardFilter'
import { DeckFormModal } from '@/features/decks/DeckFormModal'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'

export const DeckPage = () => {
  const { deckId = '' } = useParams()
  const deck = useLiveQuery(async () => (await db.decks.get(deckId)) ?? null, [deckId])
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const start = useStartSession()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [editing, setEditing] = useState(false)
  const [picking, setPicking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [query, setQuery] = useState('')

  const deckCards = useMemo(() => (deck ? resolveDeckCards(deck, cards) : []), [deck, cards])
  const visible = useMemo(() => {
    const needle = normalizeText(query)
    return needle.length === 0 ? deckCards : deckCards.filter((card) => normalizeText(`${card.front} ${card.answer}`).includes(needle))
  }, [deckCards, query])

  if (deck === undefined) return <PageSkeleton />
  if (deck === null) return <EmptyState icon={Layers} title="Baralho não encontrado" action={<ButtonLink to={paths.decks}>Ver baralhos</ButtonLink>} />

  const safely = async (action: () => Promise<void>, success?: string) => {
    try {
      await action()
      if (success !== undefined) notify({ tone: 'success', title: success })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
    }
  }

  const due = deckCards.filter((card) => {
    const review = reviews?.get(card.id)
    return review !== undefined && review.due <= Date.now()
  }).length

  return (
    <div className="space-y-5">
      <PageHeader
        title={deck.name}
        description={deck.description.length > 0 ? deck.description : undefined}
        back={{ to: paths.decks, label: 'Baralhos' }}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button icon={Play} disabled={deckCards.length === 0} onClick={() => start({ config: deckSession(deck, deckCards) })}>
              Estudar
            </Button>
            <Button variant="secondary" icon={Plus} onClick={() => setPicking(true)}>
              Adicionar cartões
            </Button>
            <IconButton icon={Heart} label={deck.favorite ? 'Remover dos favoritos' : 'Favoritar'} active={deck.favorite} className={deck.favorite ? 'text-danger' : undefined} onClick={() => void safely(() => updateDeck(deck.id, { favorite: !deck.favorite }))} />
            <IconButton icon={Pencil} label="Editar baralho" onClick={() => setEditing(true)} />
            <IconButton
              icon={Copy}
              label="Duplicar baralho"
              onClick={() =>
                void safely(async () => {
                  const copy = await duplicateDeck(deck)
                  navigate(paths.deck(copy.id))
                }, 'Baralho duplicado')
              }
            />
            <IconButton icon={Trash2} label="Excluir baralho" onClick={() => setConfirmDelete(true)} />
          </div>
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center">
          <p className="text-2xl font-semibold tabular-nums">{deckCards.length}</p>
          <p className="text-xs text-muted">cartões</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-semibold tabular-nums">{deckCards.filter((card) => reviews?.has(card.id) === true).length}</p>
          <p className="text-xs text-muted">estudados</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-semibold tabular-nums">{due}</p>
          <p className="text-xs text-muted">para revisar</p>
        </Card>
      </div>
      {deck.filter !== undefined && <p className="text-sm text-muted">Inclui automaticamente: {describeFilter(deck.filter, (id) => catalog.bookById.get(id)?.name ?? id)}</p>}
      {deckCards.length === 0 ? (
        <EmptyState icon={Layers} title="Baralho vazio" description="Adicione cartões do banco de conteúdo ou crie cartões próprios." action={<Button onClick={() => setPicking(true)}>Adicionar cartões</Button>} />
      ) : (
        <Card>
          <SearchInput value={query} onChange={setQuery} placeholder="Filtrar cartões do baralho" label="Filtrar cartões do baralho" />
          <ul className="mt-2 divide-y divide-line">
            {visible.map((card) => (
              <CardRow
                key={card.id}
                card={card}
                review={reviews?.get(card.id)}
                action={<IconButton icon={X} label="Remover do baralho" size="sm" onClick={() => void safely(() => removeCardFromDeck(deck, card.id, cards), 'Cartão removido')} />}
              />
            ))}
          </ul>
        </Card>
      )}
      <CardPickerModal
        open={picking}
        cards={cards}
        excluded={new Set(deckCards.map((card) => card.id))}
        onClose={() => setPicking(false)}
        onConfirm={(ids) =>
          void safely(async () => {
            await addCardsToDeck(deck.id, ids)
            setPicking(false)
          }, ids.length === 1 ? 'Cartão adicionado' : `${ids.length} cartões adicionados`)
        }
      />
      <DeckFormModal
        open={editing}
        title="Editar baralho"
        submitLabel="Salvar"
        initial={{ name: deck.name, description: deck.description, color: deck.color }}
        onClose={() => setEditing(false)}
        onSubmit={(draft) =>
          safely(async () => {
            await updateDeck(deck.id, { name: draft.name.trim(), description: draft.description.trim(), color: draft.color })
            setEditing(false)
          }, 'Baralho atualizado')
        }
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Excluir baralho?"
        message={`“${deck.name}” será excluído. Os cartões e o seu histórico de revisão continuam salvos.`}
        confirmLabel="Excluir"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() =>
          void safely(async () => {
            await deleteDeck(deck.id)
            navigate(paths.decks, { replace: true })
          }, 'Baralho excluído')
        }
      />
    </div>
  )
}
