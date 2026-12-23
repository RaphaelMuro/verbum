import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { TextArea, TextField } from '@/components/ui/Field'
import { deckColors, type DeckDraft } from '@/services/decks/decks'
import { cx } from '@/utils/cx'

interface DeckFormModalProps {
  open: boolean
  title: string
  initial?: DeckDraft
  submitLabel: string
  onClose: () => void
  onSubmit: (draft: DeckDraft) => Promise<void>
}

const blank: DeckDraft = { name: '', description: '', color: deckColors[0] }

export const DeckFormModal = ({ open, title, initial, submitLabel, onClose, onSubmit }: DeckFormModalProps) => {
  const [draft, setDraft] = useState<DeckDraft>(initial ?? blank)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const initialRef = useRef(initial)
  initialRef.current = initial
  useEffect(() => {
    if (open) {
      setDraft(initialRef.current ?? blank)
      setError(null)
    }
  }, [open])
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (draft.name.trim().length === 0) {
      setError('Dê um nome ao baralho.')
      return
    }
    setSaving(true)
    try {
      await onSubmit(draft)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <TextField label="Nome" value={draft.name} maxLength={60} onChange={(event) => setDraft({ ...draft, name: event.target.value })} error={error ?? undefined} autoFocus />
        <TextArea label="Descrição" rows={3} value={draft.description} maxLength={240} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Cor</legend>
          <div className="flex flex-wrap gap-2">
            {deckColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setDraft({ ...draft, color })}
                aria-label={`Cor ${color}`}
                aria-pressed={draft.color === color}
                className={cx('size-11 rounded-xl ring-offset-2 ring-offset-surface', draft.color === color && 'ring-2 ring-ink')}
                style={{ background: color }}
              />
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
