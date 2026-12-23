import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { difficultyTone } from '@/components/flashcards/cardMeta'
import { categoryLabels, difficultyLabels } from '@/services/content/cardFilter'
import { masteryLabels, masteryOf } from '@/services/scheduler/scheduler'
import { formatRef } from '@/utils/references'
import type { Flashcard } from '@/types/content'
import type { ReviewState } from '@/types/progress'
import { paths } from '@/routes/paths'

export const CardRow = ({ card, review, action }: { card: Flashcard; review?: ReviewState; action?: ReactNode }) => (
  <li className="flex items-start gap-3 py-3">
    <Link to={paths.card(card.id)} className="min-w-0 flex-1 rounded-lg hover:underline">
      <p className="line-clamp-2 font-medium">{card.front}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span>{categoryLabels[card.category]}</span>
        <span aria-hidden>·</span>
        <span className="font-serif">{formatRef(card.ref, 'short')}</span>
        <Badge tone={difficultyTone[card.difficulty]} className="text-[0.68rem]">
          {difficultyLabels[card.difficulty]}
        </Badge>
        {review !== undefined && <Badge className="text-[0.68rem]">{masteryLabels[masteryOf(review)]}</Badge>}
        {card.custom === true && <Badge tone="accent" className="text-[0.68rem]">Pessoal</Badge>}
      </div>
    </Link>
    {action}
  </li>
)
