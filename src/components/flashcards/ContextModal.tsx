import { Link } from 'react-router'
import { Modal } from '@/components/ui/Modal'
import { useCatalog } from '@/hooks/useCatalog'
import type { Flashcard } from '@/types/content'
import { paths } from '@/routes/paths'
import { formatRef } from '@/utils/references'
import { Badge } from '@/components/ui/Badge'
import { sourceLabels } from '@/components/flashcards/cardMeta'

export const ContextModal = ({ card, onClose }: { card: Flashcard | null; onClose: () => void }) => {
  const catalog = useCatalog()
  const entity = card?.entity
  const character = entity?.type === 'character' ? catalog.characterById.get(entity.id) : undefined
  const book = entity?.type === 'book' ? catalog.bookById.get(entity.id as never) : card !== null ? catalog.bookById.get(card.books[0] as never) : undefined
  const event = entity?.type === 'event' ? catalog.eventById.get(entity.id) : undefined
  const place = entity?.type === 'place' ? catalog.placeById.get(entity.id) : undefined
  return (
    <Modal open={card !== null} onClose={onClose} title="Contexto">
      {card !== null && (
        <div className="space-y-4 text-[0.95rem]">
          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">{formatRef(card.ref)}</Badge>
            <Badge tone={card.source === 'biblical' ? 'success' : 'warning'}>{sourceLabels[card.source]}</Badge>
          </div>
          {character !== undefined && (
            <section>
              <h3 className="font-serif font-semibold">{character.name}</h3>
              <p className="mt-1 text-muted">{character.summary}</p>
              <Link to={paths.character(character.id)} onClick={onClose} className="mt-2 inline-block text-sm text-accent hover:underline">
                Abrir ficha do personagem
              </Link>
            </section>
          )}
          {event !== undefined && (
            <section>
              <h3 className="font-serif font-semibold">{event.title}</h3>
              <p className="mt-1 text-muted">{event.summary}</p>
              {event.context !== undefined && <p className="mt-1 text-muted">{event.context.text}</p>}
            </section>
          )}
          {place !== undefined && (
            <section>
              <h3 className="font-serif font-semibold">{place.name}</h3>
              <p className="mt-1 text-muted">{place.summary}</p>
            </section>
          )}
          {book !== undefined && (
            <section>
              <h3 className="font-serif font-semibold">{book.name}</h3>
              <p className="mt-1 text-muted">{book.summary}</p>
              <Link to={paths.book(book.id)} onClick={onClose} className="mt-2 inline-block text-sm text-accent hover:underline">
                Ver o livro na biblioteca
              </Link>
            </section>
          )}
        </div>
      )}
    </Modal>
  )
}
