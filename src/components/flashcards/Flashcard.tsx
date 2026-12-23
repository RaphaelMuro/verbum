import { type KeyboardEvent } from 'react'
import { motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { BookOpen, Heart, Info } from 'lucide-react'
import type { Flashcard as FlashcardData } from '@/types/content'
import { Badge } from '@/components/ui/Badge'
import { categoryLabels, difficultyLabels } from '@/services/content/cardFilter'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { formatRef } from '@/utils/references'
import { cx } from '@/utils/cx'

interface FlashcardProps {
  card: FlashcardData
  revealed: boolean
  onReveal: () => void
  favorite: boolean
  onToggleFavorite?: () => void
  onOpenReference: () => void
  onOpenContext?: () => void
  reduceMotion: boolean
  swipeEnabled: boolean
  onSwipe?: (direction: 'left' | 'right') => void
  footnote?: string
}

const SWIPE_THRESHOLD = 110

export const Flashcard = ({ card, revealed, onReveal, favorite, onToggleFavorite, onOpenReference, onOpenContext, reduceMotion, swipeEnabled, onSwipe, footnote }: FlashcardProps) => {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-6, 6])
  const rightOpacity = useTransform(x, [20, SWIPE_THRESHOLD], [0, 1])
  const leftOpacity = useTransform(x, [-SWIPE_THRESHOLD, -20], [1, 0])
  const canSwipe = swipeEnabled && revealed && onSwipe !== undefined

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!canSwipe) return
    if (info.offset.x > SWIPE_THRESHOLD) onSwipe('right')
    else if (info.offset.x < -SWIPE_THRESHOLD) onSwipe('left')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!revealed && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      onReveal()
    }
  }

  const header = (
    <div className="flex items-start justify-between gap-2">
      <p className="pt-2 text-sm text-muted">
        {categoryLabels[card.category]} · {difficultyLabels[card.difficulty]}
        {card.custom === true && ' · Meu cartão'}
      </p>
      {onToggleFavorite !== undefined && (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onToggleFavorite()
        }}
        aria-pressed={favorite}
        aria-label={favorite ? 'Remover dos favoritos' : 'Favoritar'}
        className={cx('-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-xl transition-colors hover:bg-surface-2', favorite ? 'text-danger' : 'text-muted')}
      >
        <Heart size={20} fill={favorite ? 'currentColor' : 'none'} aria-hidden />
      </button>
      )}
    </div>
  )

  return (
    <div className="relative [perspective:1600px]">
      {canSwipe && (
        <>
          <motion.span style={{ opacity: rightOpacity }} className="pointer-events-none absolute top-6 left-6 z-10 rounded-lg border-2 border-success px-2 py-0.5 text-sm font-bold text-success uppercase">
            Acertei
          </motion.span>
          <motion.span style={{ opacity: leftOpacity }} className="pointer-events-none absolute top-6 right-6 z-10 rounded-lg border-2 border-danger px-2 py-0.5 text-sm font-bold text-danger uppercase">
            Errei
          </motion.span>
        </>
      )}
      <motion.div
        drag={canSwipe ? 'x' : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        onDragEnd={onDragEnd}
        style={{ x, rotate: canSwipe ? rotate : 0, touchAction: 'pan-y' }}
      >
        <motion.div
          className="grid [transform-style:preserve-3d]"
          animate={{ rotateY: revealed ? 180 : 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}
        >
          <div
            role="button"
            tabIndex={revealed ? -1 : 0}
            aria-label={revealed ? undefined : 'Toque para revelar a resposta'}
            aria-hidden={revealed}
            onClick={revealed ? undefined : onReveal}
            onKeyDown={onKeyDown}
            className="col-start-1 row-start-1 flex min-h-[22rem] flex-col rounded-[1.75rem] border border-line bg-surface p-5 shadow-[var(--shadow-lift)] [backface-visibility:hidden] sm:min-h-[24rem] sm:p-7"
          >
            {header}
            <div className="flex flex-1 items-center justify-center py-6">
              <p className="text-center text-[1.35rem] leading-snug font-medium text-balance sm:text-2xl">{card.front}</p>
            </div>
            <p className="text-center text-sm text-muted">Pense na resposta e toque para revelar</p>
          </div>
          <div
            aria-hidden={!revealed}
            className="col-start-1 row-start-1 flex min-h-[22rem] flex-col rounded-[1.75rem] border border-line bg-surface p-5 shadow-[var(--shadow-lift)] [backface-visibility:hidden] [transform:rotateY(180deg)] sm:min-h-[24rem] sm:p-7"
          >
            {header}
            <p className="mt-4 text-sm leading-snug text-muted">{card.front}</p>
            <div className="flex flex-1 flex-col justify-center py-5">
              <p className="font-serif text-[1.6rem] leading-tight font-semibold text-balance sm:text-3xl">{card.answer}</p>
              {card.detail !== undefined && <p className="mt-3 text-[0.95rem] leading-relaxed text-pretty text-muted">{card.detail}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button type="button" onClick={onOpenReference} tabIndex={revealed ? 0 : -1} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 font-serif text-[0.95rem] text-accent hover:bg-accent-soft">
                <BookOpen size={16} aria-hidden />
                {formatRef(card.ref)}
              </button>
              {onOpenContext !== undefined && (
                <button type="button" onClick={onOpenContext} tabIndex={revealed ? 0 : -1} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm text-muted hover:bg-surface-2 hover:text-ink">
                  <Info size={16} aria-hidden />
                  Contexto
                </button>
              )}
              {card.source !== 'biblical' && <Badge tone="warning">{sourceLabels[card.source]}</Badge>}
              {footnote !== undefined && <span className="ml-auto text-xs text-muted">{footnote}</span>}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}
