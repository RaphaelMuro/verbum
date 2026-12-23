import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, NotebookPen, Save, Trash2, X } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button, IconButton } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { TextArea, TextField } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { describeStorageError, db } from '@/services/database/db'
import { deleteNote, journalMoodLabels, noteCategories, noteTargetLabels, noteTargetPath, saveNote, toggleNoteFavorite, validateNote } from '@/services/notes/notes'
import { parseTags } from '@/services/cards/customCards'
import { formatDateTime } from '@/utils/date'
import { paths } from '@/routes/paths'
import type { JournalMood, Note, NoteKind, NoteTarget, NoteTargetType } from '@/types/progress'

const targetTypes = Object.keys(noteTargetLabels) as NoteTargetType[]

const targetFromParams = (params: URLSearchParams): NoteTarget | undefined => {
  const type = targetTypes.find((item) => item === params.get('tipo'))
  const id = params.get('id')
  if (type === undefined || id === null || type === 'free') return undefined
  return { type, id, label: params.get('rotulo') ?? id }
}

const Editor = ({ existing, kind, initialTarget }: { existing?: Note; kind: NoteKind; initialTarget?: NoteTarget }) => {
  const navigate = useNavigate()
  const { notify } = useToast()
  const [title, setTitle] = useState(existing?.title ?? (initialTarget === undefined ? '' : initialTarget.label))
  const [body, setBody] = useState(existing?.body ?? '')
  const [category, setCategory] = useState(existing?.category ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')
  const [mood, setMood] = useState<JournalMood>(existing?.journalMood ?? 'reflection')
  const [target, setTarget] = useState<NoteTarget | undefined>(existing?.target ?? initialTarget)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isJournal = kind === 'journal'
  const listPath = isJournal ? paths.journal : paths.notes
  const targetPath = target === undefined ? null : noteTargetPath(target)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const draft = { kind, title, body, category: category.trim(), tags: parseTags(tags), journalMood: isJournal ? mood : undefined, target }
    const problem = validateNote(draft)
    setError(problem)
    if (problem !== null) return
    setSaving(true)
    try {
      const saved = await saveNote(draft, existing)
      notify({ tone: 'success', title: existing === undefined ? 'Salvo' : 'Alterações salvas' })
      if (existing === undefined) navigate(paths.note(saved.id), { replace: true })
    } catch (failure) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(failure) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow={isJournal ? 'Diário' : 'Anotação'}
        title={existing === undefined ? (isJournal ? 'Nova entrada' : 'Nova anotação') : existing.title}
        description={existing === undefined ? undefined : `Criada em ${formatDateTime(existing.createdAt)} · editada em ${formatDateTime(existing.updatedAt)}`}
        back={{ to: listPath, label: isJournal ? 'Diário' : 'Anotações' }}
        actions={
          existing === undefined ? undefined : (
            <div className="flex gap-1">
              <IconButton icon={Heart} label={existing.favorite ? 'Remover dos favoritos' : 'Favoritar'} className={existing.favorite ? 'text-danger' : undefined} active={existing.favorite} onClick={() => void toggleNoteFavorite(existing)} />
              <IconButton icon={Trash2} label="Excluir" onClick={() => setConfirmDelete(true)} />
            </div>
          )
        }
      />
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        {target !== undefined && (
          <Card tone="muted" className="flex items-center gap-3">
            <NotebookPen className="size-5 text-accent" aria-hidden />
            <div className="min-w-0 flex-1 text-sm">
              <span className="text-muted">{noteTargetLabels[target.type]}: </span>
              {targetPath === null ? <span className="font-medium">{target.label}</span> : <Link to={targetPath} className="font-medium hover:underline">{target.label}</Link>}
            </div>
            <IconButton icon={X} size="sm" label="Desvincular" onClick={() => setTarget(undefined)} />
          </Card>
        )}
        {isJournal && (
          <Segmented label="Tipo de entrada" value={mood} onChange={setMood} options={(Object.keys(journalMoodLabels) as JournalMood[]).map((value) => ({ value, label: journalMoodLabels[value] }))} />
        )}
        <TextField label="Título" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} error={error ?? undefined} />
        <TextArea label={isJournal ? 'O que você quer registrar?' : 'Texto'} rows={12} value={body} onChange={(event) => setBody(event.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <TextField label="Categoria" value={category} list="note-categories" maxLength={40} onChange={(event) => setCategory(event.target.value)} placeholder="Ex.: Aula" />
            <datalist id="note-categories">
              {noteCategories.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          </div>
          <TextField label="Etiquetas" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="fé, reis" hint="Separe por vírgulas." />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => navigate(listPath)}>
            Voltar
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            Salvar
          </Button>
        </div>
      </form>
      {existing !== undefined && (
        <ConfirmDialog
          open={confirmDelete}
          title="Excluir anotação?"
          message="Esta anotação será apagada deste dispositivo. Esta ação não pode ser desfeita."
          confirmLabel="Excluir"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() =>
            void deleteNote(existing.id)
              .then(() => {
                notify({ tone: 'success', title: 'Anotação excluída' })
                navigate(listPath, { replace: true })
              })
              .catch((failure: unknown) => notify({ tone: 'error', title: 'Não foi possível excluir', description: describeStorageError(failure) }))
          }
        />
      )}
    </div>
  )
}

export const NoteEditorPage = () => {
  const { noteId = 'nova' } = useParams()
  const [params] = useSearchParams()
  const isNew = noteId === 'nova'
  const existing = useLiveQuery(async () => (isNew ? null : ((await db.notes.get(noteId)) ?? null)), [noteId, isNew])
  if (isNew) return <Editor kind={params.get('diario') === '1' ? 'journal' : 'note'} initialTarget={targetFromParams(params)} />
  if (existing === undefined) return <PageSkeleton />
  if (existing === null) return <EmptyState icon={NotebookPen} title="Anotação não encontrada" />
  return <Editor key={existing.id} existing={existing} kind={existing.kind} />
}
