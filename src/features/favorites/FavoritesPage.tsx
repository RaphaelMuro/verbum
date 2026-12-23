import { useState } from 'react'
import { Link } from 'react-router'
import { Heart, Play, X } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button, IconButton } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useFavorites } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db } from '@/services/database/db'
import { favoritesSession } from '@/services/session/sessionPresets'
import { formatDateTime } from '@/utils/date'
import { refPath } from '@/components/explore/RefLink'
import { paths } from '@/routes/paths'
import { isBookId } from '@/utils/references'
import type { Favorite, FavoriteType } from '@/types/progress'

const typeLabels: Record<FavoriteType, string> = {
  card: 'Cartões',
  verse: 'Versículos',
  character: 'Personagens',
  book: 'Livros',
  place: 'Lugares',
  event: 'Acontecimentos',
  theme: 'Temas',
  connection: 'Conexões',
  deck: 'Baralhos',
  lesson: 'Estudos',
}

const favoritePath = (favorite: Favorite): string => {
  switch (favorite.type) {
    case 'card':
      return paths.card(favorite.targetId)
    case 'verse':
      return refPath(favorite.targetId)
    case 'character':
      return paths.character(favorite.targetId)
    case 'book':
      return isBookId(favorite.targetId) ? paths.book(favorite.targetId) : paths.books
    case 'place':
      return paths.place(favorite.targetId)
    case 'event':
      return paths.event(favorite.targetId)
    case 'theme':
      return paths.theme(favorite.targetId)
    case 'connection':
      return paths.connection(favorite.targetId)
    case 'deck':
      return paths.deck(favorite.targetId)
    case 'lesson':
      return paths.lesson(favorite.targetId)
  }
}

export const FavoritesPage = () => {
  const favorites = useFavorites()
  const [type, setType] = useState<FavoriteType | null>(null)
  const start = useStartSession()
  if (favorites === undefined) return <PageSkeleton />
  const types = (Object.keys(typeLabels) as FavoriteType[]).filter((item) => favorites.some((favorite) => favorite.type === item))
  const visible = type === null ? favorites : favorites.filter((favorite) => favorite.type === type)
  const cardCount = favorites.filter((favorite) => favorite.type === 'card').length
  return (
    <div className="space-y-5">
      <PageHeader
        title="Favoritos"
        actions={
          cardCount > 0 ? (
            <Button icon={Play} onClick={() => start({ config: favoritesSession(Math.min(cardCount, 30)) })}>
              Estudar cartões favoritos ({cardCount})
            </Button>
          ) : undefined
        }
      />
      {favorites.length === 0 ? (
        <EmptyState icon={Heart} title="Nenhum favorito ainda" description="Toque no coração em cartões, versículos, personagens e outros conteúdos para guardá-los aqui." />
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Chip selected={type === null} onClick={() => setType(null)}>
              Todos ({favorites.length})
            </Chip>
            {types.map((item) => (
              <Chip key={item} selected={type === item} onClick={() => setType(type === item ? null : item)}>
                {typeLabels[item]} ({favorites.filter((favorite) => favorite.type === item).length})
              </Chip>
            ))}
          </div>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
            {visible.map((favorite) => (
              <li key={favorite.id} className="flex items-center gap-3 py-3">
                <Link to={favoritePath(favorite)} className="min-w-0 flex-1 hover:underline">
                  <p className="line-clamp-2 font-medium">{favorite.label}</p>
                  <p className="text-xs text-muted">
                    {typeLabels[favorite.type]} · {formatDateTime(favorite.createdAt)}
                  </p>
                </Link>
                <IconButton icon={X} size="sm" label={`Remover ${favorite.label} dos favoritos`} onClick={() => void db.favorites.delete(favorite.id)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
