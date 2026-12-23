import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Layers3, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/States'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { CardRow } from '@/components/cards/CardRow'
import { useAllCards } from '@/hooks/useCatalog'
import { useReviewMap } from '@/hooks/useProgress'
import { categoryLabels, categoryOrder, difficultyLabels, difficultyOrder } from '@/services/content/cardFilter'
import { masteryLabels, masteryOf } from '@/services/scheduler/scheduler'
import { normalizeText } from '@/utils/text'
import { formatRef } from '@/utils/references'
import { paths } from '@/routes/paths'
import type { MasteryStatus } from '@/types/progress'

const PAGE = 50

export const CardsPage = () => {
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const [params, setParams] = useSearchParams()
  const [limit, setLimit] = useState(PAGE)
  const query = params.get('q') ?? ''
  const category = params.get('categoria') ?? ''
  const difficulty = params.get('nivel') ?? ''
  const status = params.get('estado') ?? ''
  const origin = params.get('origem') ?? ''
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === '') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
    setLimit(PAGE)
  }
  const filtered = useMemo(() => {
    const needle = normalizeText(query)
    return cards.filter((card) => {
      if (category !== '' && card.category !== category) return false
      if (difficulty !== '' && card.difficulty !== difficulty) return false
      if (origin === 'pessoal' && card.custom !== true) return false
      if (origin === 'banco' && card.custom === true) return false
      if (status !== '' && masteryOf(reviews?.get(card.id)) !== status) return false
      return needle.length === 0 || normalizeText(`${card.front} ${card.answer} ${formatRef(card.ref)} ${card.tags.join(' ')}`).includes(needle)
    })
  }, [cards, reviews, query, category, difficulty, status, origin])

  return (
    <div>
      <PageHeader
        title="Todos os cartões"
        actions={
          <ButtonLink to={paths.newCard} icon={Plus}>
            Criar cartão
          </ButtonLink>
        }
      />
      <ListToolbar query={query} onQuery={(value) => update('q', value)} placeholder="Buscar pergunta, resposta, referência" />
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <SelectField label="Categoria" value={category} onChange={(event) => update('categoria', event.target.value)} options={[{ value: '', label: 'Todas' }, ...categoryOrder.map((id) => ({ value: id, label: categoryLabels[id] }))]} />
        <SelectField label="Dificuldade" value={difficulty} onChange={(event) => update('nivel', event.target.value)} options={[{ value: '', label: 'Todas' }, ...difficultyOrder.map((id) => ({ value: id, label: difficultyLabels[id] }))]} />
        <SelectField
          label="Estado"
          value={status}
          onChange={(event) => update('estado', event.target.value)}
          options={[{ value: '', label: 'Todos' }, ...(Object.keys(masteryLabels) as MasteryStatus[]).map((id) => ({ value: id, label: masteryLabels[id] }))]}
        />
        <SelectField
          label="Origem"
          value={origin}
          onChange={(event) => update('origem', event.target.value)}
          options={[
            { value: '', label: 'Todas' },
            { value: 'banco', label: 'Banco do Verbum' },
            { value: 'pessoal', label: 'Meus cartões' },
          ]}
        />
      </div>
      <ResultCount count={filtered.length} singular="cartão" plural="cartões" />
      {filtered.length === 0 ? (
        <EmptyState icon={Layers3} title="Nenhum cartão encontrado" description="Ajuste a busca ou os filtros." />
      ) : (
        <>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
            {filtered.slice(0, limit).map((card) => (
              <CardRow key={card.id} card={card} review={reviews?.get(card.id)} />
            ))}
          </ul>
          {filtered.length > limit && (
            <div className="mt-4 text-center">
              <Button variant="secondary" onClick={() => setLimit(limit + PAGE)}>
                Mostrar mais ({filtered.length - limit} restantes)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
