import { loadPassage } from '@/services/bible/bibleService'
import type { TranslationId } from '@/services/bible/translations'
import { translationById } from '@/services/bible/translations'
import { useAsync } from '@/hooks/useAsync'
import { Skeleton } from '@/components/ui/States'
import type { RefString } from '@/types/content'
import { parseRef } from '@/utils/references'

export const PassageText = ({ refString, translation = 'blivre', maxVerses = 40 }: { refString: RefString; translation?: TranslationId; maxVerses?: number }) => {
  const state = useAsync(() => loadPassage(translation, refString), [refString, translation])
  if (state.status === 'loading')
    return (
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    )
  if (state.status === 'error') return <p className="text-sm text-muted">{state.error.message}</p>
  const verses = state.value.slice(0, maxVerses)
  const multiChapter = new Set(verses.map((verse) => verse.chapter)).size > 1 || parseRef(refString).verse === undefined
  return (
    <div>
      <p className="font-serif text-[1.05rem] leading-relaxed">
        {verses.map((verse) => (
          <span key={`${verse.chapter}:${verse.verse}`}>
            <sup className="mr-0.5 font-sans text-[0.65rem] font-semibold text-accent">{multiChapter ? `${verse.chapter}:${verse.verse}` : verse.verse}</sup>
            {verse.text}{' '}
          </span>
        ))}
      </p>
      {state.value.length > maxVerses && <p className="mt-2 text-xs text-muted">Trecho longo: mostrando os primeiros {maxVerses} versículos.</p>}
      <p className="mt-3 text-xs text-muted">{translationById.get(translation)?.name}</p>
    </div>
  )
}
