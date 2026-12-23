import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SearchInput, SelectField } from '@/components/ui/Field'
import { categoryLabels, categoryOrder } from '@/services/content/cardFilter'
import { normalizeText } from '@/utils/text'
import { formatRef } from '@/utils/references'
import type { Flashcard } from '@/types/content'
import { cx } from '@/utils/cx'

interface CardPickerModalProps {
  open: boolean
  cards: Flashcard[]
  excluded: Set<string>
  onClose: () => void
  onConfirm: (ids: string[]) => void
}

export const CardPickerModal = ({ open, cards, excluded, onClose, onConfirm }: CardPickerModalProps) => {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const results = useMemo(() => {
    const needle = normalizeText(query)
    return cards
      .filter((card) => !excluded.has(card.id))
      .filter((card) => category === '' || card.category === category)
      .filter((card) => needle.length === 0 || normalizeText(`${card.front} ${card.answer} ${formatRef(card.ref)} ${card.tags.join(' ')}`).includes(needle))
      .slice(0, 80)
  }, [cards, excluded, query, category])
  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }
  const close = () => {
    setSelected(new Set())
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title="Adicionar cartões"
      description="Busque por pergunta, resposta, referência ou etiqueta."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button
            disabled={selected.size === 0}
            onClick={() => {
              onConfirm([...selected])
              setSelected(new Set())
            }}
          >
            Adicionar {selected.size > 0 ? selected.size : ''}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar cartões" label="Buscar cartões" autoFocus />
        <SelectField label="Categoria" value={category} onChange={(event) => setCategory(event.target.value)} options={[{ value: '', label: 'Todas as categorias' }, ...categoryOrder.map((id) => ({ value: id, label: categoryLabels[id] }))]} />
        <ul className="max-h-[45vh] divide-y divide-line overflow-y-auto">
          {results.map((card) => {
            const isSelected = selected.has(card.id)
            return (
              <li key={card.id}>
                <button type="button" onClick={() => toggle(card.id)} aria-pressed={isSelected} className="flex min-h-12 w-full items-start gap-3 px-1 py-2.5 text-left hover:bg-surface-2">
                  <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border', isSelected ? 'border-primary bg-primary text-on-primary' : 'border-line-strong')} aria-hidden>
                    {isSelected && <Check className="size-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium">{card.front}</span>
                    <span className="text-xs text-muted">
                      {categoryLabels[card.category]} · {formatRef(card.ref, 'short')}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
          {results.length === 0 && <li className="py-6 text-center text-sm text-muted">Nenhum cartão encontrado.</li>}
        </ul>
        {results.length === 80 && <p className="text-xs text-muted">Mostrando os primeiros 80 resultados. Refine a busca.</p>}
      </div>
    </Modal>
  )
}
