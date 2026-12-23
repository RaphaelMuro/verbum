import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { Badge } from '@/components/ui/Badge'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { RefLink } from '@/components/explore/RefLink'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useCatalog } from '@/hooks/useCatalog'
import { categoryLabels } from '@/services/content/cardFilter'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { CategoryId } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

const curiosityCategories: CategoryId[] = ['curiosities', 'treasures', 'miracles', 'parables', 'context']

export const CuriositiesPage = () => {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | CategoryId>('all')
  const [testament, setTestament] = useState<'both' | 'old' | 'new'>('both')
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const cards = useMemo(() => {
    const term = normalizeText(query)
    return catalog.cards.filter(
      (card) =>
        curiosityCategories.includes(card.category) &&
        (category === 'all' || card.category === category) &&
        (testament === 'both' || card.testament === testament) &&
        (term === '' || normalizeText(`${card.front} ${card.answer} ${card.detail ?? ''}`).includes(term)),
    )
  }, [catalog.cards, query, category, testament])
  const toggle = (id: string) => setRevealed((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  return (
    <div>
      <PageHeader
        title="Detalhes que passam despercebidos"
        back={{ to: paths.explore, label: 'Explorar' }}
      />
      <PracticePanel title="Curiosidades" filter={{ categories: category === 'all' ? curiosityCategories : [category], testament }} description="Detalhes do texto bíblico, em flashcards ou quiz de marcar." />
      <ListToolbar query={query} onQuery={setQuery} placeholder="Buscar curiosidade">
        <Segmented label="Testamento" value={testament} onChange={setTestament} options={[{ value: 'both', label: 'Ambos' }, { value: 'old', label: 'AT' }, { value: 'new', label: 'NT' }]} />
      </ListToolbar>
      <Segmented label="Categoria" value={category} onChange={setCategory} options={[{ value: 'all' as const, label: 'Todas' }, ...curiosityCategories.map((value) => ({ value, label: categoryLabels[value] }))]} className="mb-4" />
      <ResultCount count={cards.length} singular="item" plural="itens" />
      <ul className="grid gap-3 md:grid-cols-2">
        {cards.map((card) => (
          <li key={card.id} className="flex flex-col rounded-2xl border border-line bg-surface p-4">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone="accent">{categoryLabels[card.category]}</Badge>
              {card.source !== 'biblical' && <Badge tone="warning">{sourceLabels[card.source]}</Badge>}
            </div>
            <p className="font-medium">{card.front}</p>
            {revealed.has(card.id) ? (
              <div className="mt-2">
                <p className="font-serif text-lg font-semibold">{card.answer}</p>
                {card.detail !== undefined && <p className="mt-1 text-sm text-muted">{card.detail}</p>}
                <RefLink refString={card.ref} className="mt-1 inline-block text-sm" />
              </div>
            ) : (
              <button type="button" onClick={() => toggle(card.id)} className="mt-3 min-h-10 self-start rounded-xl border border-line px-3.5 text-sm font-medium hover:border-line-strong">
                Revelar
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
