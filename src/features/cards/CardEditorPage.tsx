import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Save } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SelectField, TextArea, TextField } from '@/components/ui/Field'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { Flashcard } from '@/components/flashcards/Flashcard'
import { useSettings } from '@/app/SettingsProvider'
import { db, describeStorageError } from '@/services/database/db'
import { draftToCard, parseTags, saveCustomCard, validateDraft, type CustomCardDraft, type DraftErrors } from '@/services/cards/customCards'
import { categoryLabels, categoryOrder, difficultyLabels, difficultyOrder } from '@/services/content/cardFilter'
import { formatRef, parseHumanRef, toRefString } from '@/utils/references'
import { paths } from '@/routes/paths'
import type { CustomCard } from '@/types/progress'

const emptyDraft: CustomCardDraft = { front: '', answer: '', detail: '', ref: '', category: 'verses', difficulty: 'intermediate', tags: [] }

const Editor = ({ existing }: { existing?: CustomCard }) => {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { settings } = useSettings()
  const [draft, setDraft] = useState<CustomCardDraft>(() =>
    existing === undefined ? emptyDraft : { front: existing.front, answer: existing.answer, detail: existing.detail ?? '', ref: existing.ref, category: existing.category, difficulty: existing.difficulty, tags: existing.tags },
  )
  const [refInput, setRefInput] = useState(existing === undefined ? '' : formatRef(existing.ref))
  const [tagsInput, setTagsInput] = useState(existing?.tags.join(', ') ?? '')
  const [errors, setErrors] = useState<DraftErrors>({})
  const [revealed, setRevealed] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const parsed = parseHumanRef(refInput)
    setDraft((current) => ({ ...current, ref: parsed === null || parsed.chapter === undefined ? '' : toRefString(parsed) }))
  }, [refInput])

  const preview = useMemo(() => (draft.ref === '' || draft.front.trim() === '' ? null : draftToCard({ ...draft, tags: parseTags(tagsInput) }, 'preview', 0, 0)), [draft, tagsInput])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const complete = { ...draft, tags: parseTags(tagsInput) }
    const found = validateDraft(complete)
    if (refInput.trim().length > 0 && draft.ref === '') found.ref = 'Referência não reconhecida. Use, por exemplo, Gênesis 6:14 ou Mt 4:18-20.'
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const saved = await saveCustomCard(complete, existing)
      notify({ tone: 'success', title: existing === undefined ? 'Cartão criado' : 'Cartão atualizado' })
      navigate(paths.card(saved.id), { replace: true })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={existing === undefined ? 'Criar cartão' : 'Editar cartão'}
        back={{ to: existing === undefined ? paths.cards : paths.card(existing.id), label: existing === undefined ? 'Cartões' : 'Cartão' }}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <TextArea label="Pergunta" rows={3} maxLength={300} value={draft.front} onChange={(event) => setDraft({ ...draft, front: event.target.value })} error={errors.front} />
          <TextArea label="Resposta" rows={2} maxLength={300} value={draft.answer} onChange={(event) => setDraft({ ...draft, answer: event.target.value })} error={errors.answer} />
          <TextArea label="Explicação ou contexto (opcional)" rows={3} maxLength={600} value={draft.detail} onChange={(event) => setDraft({ ...draft, detail: event.target.value })} />
          <TextField
            label="Referência bíblica"
            value={refInput}
            onChange={(event) => setRefInput(event.target.value)}
            placeholder="Ex.: Gênesis 6:14"
            hint={draft.ref === '' ? 'Livro, capítulo e versículo.' : `Reconhecida: ${formatRef(draft.ref)}`}
            error={errors.ref}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField label="Categoria" value={draft.category} onChange={(event) => setDraft({ ...draft, category: categoryOrder.find((id) => id === event.target.value) ?? draft.category })} options={categoryOrder.map((id) => ({ value: id, label: categoryLabels[id] }))} />
            <SelectField label="Dificuldade" value={draft.difficulty} onChange={(event) => setDraft({ ...draft, difficulty: difficultyOrder.find((id) => id === event.target.value) ?? draft.difficulty })} options={difficultyOrder.map((id) => ({ value: id, label: difficultyLabels[id] }))} />
          </div>
          <TextField label="Etiquetas" value={tagsInput} onChange={(event) => setTagsInput(event.target.value)} placeholder="reis, profetas" hint="Separe por vírgulas." />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" icon={Save} loading={saving}>
              Salvar cartão
            </Button>
          </div>
        </form>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-sm font-medium text-muted">Pré-visualização</p>
          {preview === null ? (
            <Card tone="muted" className="grid min-h-60 place-items-center text-center text-sm text-muted">
              Preencha a pergunta e uma referência válida para ver o cartão.
            </Card>
          ) : (
            <Flashcard
              card={preview}
              revealed={revealed}
              onReveal={() => setRevealed(!revealed)}
              favorite={false}
              onOpenReference={() => setRevealed(true)}
              reduceMotion={settings.reduceMotion}
              swipeEnabled={false}
              footnote="Toque para virar"
            />
          )}
        </div>
      </div>
    </div>
  )
}

export const CardEditorPage = () => {
  const { cardId } = useParams()
  const id = cardId === undefined ? undefined : decodeURIComponent(cardId)
  const existing = useLiveQuery(async () => (id === undefined ? null : ((await db.customCards.get(id)) ?? null)), [id])
  if (id === undefined) return <Editor />
  if (existing === undefined) return <PageSkeleton />
  if (existing === null) return <EmptyState icon={Save} title="Cartão pessoal não encontrado" description="Somente cartões criados por você podem ser editados." />
  return <Editor existing={existing} />
}
