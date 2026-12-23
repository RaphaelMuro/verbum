import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, Layers, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { useAllCards } from '@/hooks/useCatalog'
import { db, describeStorageError } from '@/services/database/db'
import { createDeck, resolveDeckCards } from '@/services/decks/decks'
import { DeckFormModal } from '@/features/decks/DeckFormModal'
import { formatDateTime } from '@/utils/date'
import { paths } from '@/routes/paths'

export const DecksPage = () => {
  const decks = useLiveQuery(() => db.decks.orderBy('updatedAt').reverse().toArray(), [])
  const { cards } = useAllCards()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  const { notify } = useToast()
  if (decks === undefined) return <PageSkeleton />
  const sorted = [...decks].sort((a, b) => Number(b.favorite) - Number(a.favorite))
  return (
    <div>
      <PageHeader
        title="Baralhos"
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            Novo baralho
          </Button>
        }
      />
      {sorted.length === 0 ? (
        <EmptyState icon={Layers} title="Nenhum baralho criado" description="Crie um baralho e adicione cartões do banco ou cartões próprios." action={<Button onClick={() => setCreating(true)}>Criar baralho</Button>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((deck) => {
            const count = resolveDeckCards(deck, cards).length
            return (
              <li key={deck.id}>
                <Link to={paths.deck(deck.id)} className="flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: deck.color }}>
                    <Layers className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate font-semibold">{deck.name}</h2>
                      {deck.favorite && <Heart className="size-4 shrink-0 fill-danger text-danger" aria-label="Favorito" />}
                    </div>
                    <p className="text-sm text-muted">{count === 1 ? '1 cartão' : `${count} cartões`}</p>
                    {deck.description.length > 0 && <p className="mt-1 line-clamp-2 text-sm text-muted">{deck.description}</p>}
                    <p className="mt-1 text-xs text-muted">{deck.lastStudiedAt === undefined ? 'Ainda não estudado' : `Estudado em ${formatDateTime(deck.lastStudiedAt)}`}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <DeckFormModal
        open={creating}
        title="Novo baralho"
        submitLabel="Criar"
        onClose={() => setCreating(false)}
        onSubmit={async (draft) => {
          try {
            const deck = await createDeck(draft)
            setCreating(false)
            navigate(paths.deck(deck.id))
          } catch (error) {
            notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
          }
        }}
      />
    </div>
  )
}
