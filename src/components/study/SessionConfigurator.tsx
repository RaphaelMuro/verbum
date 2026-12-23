import type { ReactNode } from 'react'
import type { CategoryId, Difficulty } from '@/types/content'
import type { SessionConfig, SessionKind, SessionOrder } from '@/types/progress'
import { Chip } from '@/components/ui/Badge'
import { Segmented } from '@/components/ui/Segmented'
import { Switch } from '@/components/ui/Field'
import { BookPicker } from '@/components/study/BookPicker'
import { categoryLabels, categoryOrder, difficultyLabels, difficultyOrder } from '@/services/content/cardFilter'

export const sessionKindLabels: Record<SessionKind, string> = {
  new: 'Novos cartões',
  review: 'Revisão',
  mixed: 'Misturado',
  mistakes: 'Somente erros',
  favorites: 'Somente favoritos',
  random: 'Aleatório',
}

export const sessionOrderLabels: Record<SessionOrder, string> = {
  random: 'Aleatória',
  sequential: 'Sequencial',
  book: 'Por livro',
  difficulty: 'Por dificuldade',
  priority: 'Prioridade de revisão',
}

const sizes = [5, 10, 20, 30, 50]

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="space-y-2.5">
    <legend className="mb-2.5 text-sm font-semibold">{title}</legend>
    {children}
  </fieldset>
)

export const SessionConfigurator = ({ value, onChange, available }: { value: SessionConfig; onChange: (value: SessionConfig) => void; available: number | null }) => {
  const toggleCategory = (id: CategoryId) => {
    const current = value.filter.categories
    onChange({ ...value, filter: { ...value.filter, categories: current.includes(id) ? current.filter((item) => item !== id) : [...current, id] } })
  }
  const setDifficulty = (id: Difficulty | 'mixed') => onChange({ ...value, filter: { ...value.filter, difficulties: id === 'mixed' ? [] : [id] } })
  const difficulty = value.filter.difficulties.length === 1 ? value.filter.difficulties[0] : 'mixed'
  return (
    <div className="space-y-6">
      <Group title="Testamento">
        <Segmented
          label="Testamento"
          value={value.filter.testament}
          onChange={(testament) => onChange({ ...value, filter: { ...value.filter, testament } })}
          options={[
            { value: 'both', label: 'Ambos' },
            { value: 'old', label: 'Antigo' },
            { value: 'new', label: 'Novo' },
          ]}
        />
      </Group>
      <Group title="Livros">
        <BookPicker value={value.filter.books} onChange={(books) => onChange({ ...value, filter: { ...value.filter, books } })} />
      </Group>
      <Group title="Categorias">
        <div className="flex flex-wrap gap-2">
          <Chip selected={value.filter.categories.length === 0} onClick={() => onChange({ ...value, filter: { ...value.filter, categories: [] } })}>
            Todas
          </Chip>
          {categoryOrder.map((id) => (
            <Chip key={id} selected={value.filter.categories.includes(id)} onClick={() => toggleCategory(id)}>
              {categoryLabels[id]}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Dificuldade">
        <div className="flex flex-wrap gap-2">
          <Chip selected={difficulty === 'mixed'} onClick={() => setDifficulty('mixed')}>
            Mista
          </Chip>
          {difficultyOrder.map((id) => (
            <Chip key={id} selected={difficulty === id} onClick={() => setDifficulty(id)}>
              {difficultyLabels[id]}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Quantidade">
        <div className="flex flex-wrap items-center gap-2">
          {sizes.map((size) => (
            <Chip key={size} selected={value.size === size} onClick={() => onChange({ ...value, size })}>
              {size}
            </Chip>
          ))}
          <label className="flex items-center gap-2 text-sm text-muted">
            Outra:
            <input
              type="number"
              min={1}
              max={500}
              inputMode="numeric"
              value={value.size}
              onChange={(event) => onChange({ ...value, size: Math.min(500, Math.max(1, Number(event.target.value) || 1)) })}
              className="min-h-10 w-20 rounded-xl border border-line bg-surface px-2.5 text-ink"
              aria-label="Quantidade personalizada"
            />
          </label>
        </div>
      </Group>
      <Group title="Tipo de sessão">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(sessionKindLabels) as SessionKind[]).map((kind) => (
            <Chip key={kind} selected={value.kind === kind} onClick={() => onChange({ ...value, kind })}>
              {sessionKindLabels[kind]}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Ordem">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(sessionOrderLabels) as SessionOrder[]).map((order) => (
            <Chip key={order} selected={value.order === order} onClick={() => onChange({ ...value, order })}>
              {sessionOrderLabels[order]}
            </Chip>
          ))}
        </div>
      </Group>
      <Switch checked={value.reverse} onChange={(reverse) => onChange({ ...value, reverse })} label="Modo reverso" description="Inverte pergunta e resposta quando isso não gera ambiguidade (ex.: profissão → personagem)." />
      {available !== null && <p className="text-sm text-muted">{available === 0 ? 'Nenhum cartão disponível com estes filtros.' : `${available} ${available === 1 ? 'cartão disponível' : 'cartões disponíveis'} com estes filtros.`}</p>}
    </div>
  )
}
