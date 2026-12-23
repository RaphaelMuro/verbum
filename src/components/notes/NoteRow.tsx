import { Link } from 'react-router'
import { Heart } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { journalMoodLabels, noteTargetLabels } from '@/services/notes/notes'
import { formatDateTime } from '@/utils/date'
import { paths } from '@/routes/paths'
import type { Note } from '@/types/progress'

export const NoteRow = ({ note }: { note: Note }) => (
  <li>
    <Link to={paths.note(note.id)} className="block rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{note.title}</h2>
        {note.favorite && <Heart className="size-4 shrink-0 fill-danger text-danger" aria-label="Favorita" />}
      </div>
      {note.body.length > 0 && <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-muted">{note.body}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span>{formatDateTime(note.updatedAt)}</span>
        {note.journalMood !== undefined && <Badge tone="accent">{journalMoodLabels[note.journalMood]}</Badge>}
        {note.category.length > 0 && <Badge>{note.category}</Badge>}
        {note.target !== undefined && (
          <Badge tone="info">
            {noteTargetLabels[note.target.type]}: {note.target.label}
          </Badge>
        )}
        {note.tags.map((tag) => (
          <span key={tag}>#{tag}</span>
        ))}
      </div>
    </Link>
  </li>
)
