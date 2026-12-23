import { useNavigate } from 'react-router'
import { Heart, ListChecks, NotebookPen, Play, Presentation, Waypoints } from 'lucide-react'
import { usePractice } from '@/components/practice/usePractice'
import type { QuizKind } from '@/services/quiz/quizTypes'
import { Button } from '@/components/ui/Button'
import { useFavoriteToggle } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { useToast } from '@/components/ui/Toast'
import type { FavoriteType, LessonSourceType, NoteTargetType } from '@/types/progress'
import type { SessionConfig } from '@/types/progress'
import { paths } from '@/routes/paths'

interface EntityActionsProps {
  favorite: { type: FavoriteType; id: string; label: string }
  session?: SessionConfig
  cardCount?: number
  note?: { type: NoteTargetType; id: string; label: string }
  lesson?: { type: LessonSourceType; id: string }
  graphId?: string
  quizKinds?: QuizKind[]
}

export const noteLink = (type: NoteTargetType, id: string, label: string): string => `${paths.note('nova')}?tipo=${type}&id=${encodeURIComponent(id)}&rotulo=${encodeURIComponent(label)}`

export const lessonLink = (type: LessonSourceType, id: string): string => `${paths.lesson('nova')}?tipo=${type}&id=${encodeURIComponent(id)}`

export const EntityActions = ({ favorite, session, cardCount, note, lesson, graphId, quizKinds }: EntityActionsProps) => {
  const practice = usePractice({ title: session?.title ?? favorite.label, filter: session?.filter ?? { cardIds: ['sem-cartoes'] }, quizKinds })
  const { isFavorite, toggle } = useFavoriteToggle(favorite.type, favorite.id, favorite.label)
  const start = useStartSession()
  const navigate = useNavigate()
  const { notify } = useToast()
  return (
    <div className="flex flex-wrap items-center gap-2">
      {session !== undefined && (cardCount === undefined || cardCount > 0) && (
        <Button icon={Play} onClick={() => start({ config: session })}>
          Estudar{cardCount === undefined ? '' : ` (${cardCount})`}
        </Button>
      )}
      {session !== undefined && practice.quizAvailable && (
        <Button variant="secondary" icon={ListChecks} onClick={practice.startQuiz}>
          Quiz
        </Button>
      )}
      <span className="basis-full" />
      <Button
        variant="ghost"
        size="sm"
        icon={Heart}
        className={isFavorite ? 'text-danger' : undefined}
        aria-pressed={isFavorite}
        onClick={() =>
          void toggle().then((added) => notify({ tone: 'success', title: added ? 'Adicionado aos favoritos' : 'Removido dos favoritos' }))
        }
      >
        {isFavorite ? 'Favorito' : 'Favoritar'}
      </Button>
      {note !== undefined && (
        <Button variant="ghost" size="sm" icon={NotebookPen} onClick={() => navigate(noteLink(note.type, note.id, note.label))}>
          Anotar
        </Button>
      )}
      {lesson !== undefined && (
        <Button variant="ghost" size="sm" icon={Presentation} onClick={() => navigate(lessonLink(lesson.type, lesson.id))}>
          Preparar aula
        </Button>
      )}
      {graphId !== undefined && (
        <Button variant="ghost" size="sm" icon={Waypoints} onClick={() => navigate(paths.graphFocus(graphId))}>
          Ver no mapa
        </Button>
      )}
    </div>
  )
}
