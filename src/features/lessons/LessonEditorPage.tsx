import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, Clock, FileDown, FileText, Heart, Presentation, Printer, Save, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Button, IconButton } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { TextArea, TextField } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { refPath } from '@/components/explore/RefLink'
import { useCatalog } from '@/hooks/useCatalog'
import { useFavoriteToggle } from '@/hooks/useProgress'
import { db, describeStorageError } from '@/services/database/db'
import { buildLessonDraft, lessonDurations, lessonFields, timeDistribution, type LessonField } from '@/services/lessons/lessonBuilder'
import { downloadText } from '@/services/export/download'
import { lessonSourceLabels } from '@/features/lessons/LessonsPage'
import { formatRef, parseHumanRef, toRefString } from '@/utils/references'
import { createId } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { Lesson, LessonSourceType } from '@/types/progress'

const sourceTypes = Object.keys(lessonSourceLabels) as LessonSourceType[]

const lessonMarkdown = (lesson: Lesson): string => {
  const slots = timeDistribution(lesson.duration)
  const sections = lessonFields
    .filter((field) => field.key !== 'title' && lesson[field.key].trim().length > 0)
    .map((field) => `## ${field.label}\n\n${lesson[field.key].trim()}`)
  return [`# ${lesson.title}`, `Texto-base: ${formatRef(lesson.baseText)} · Duração: ${lesson.duration} minutos`, ...sections, `## Distribuição do tempo\n\n${slots.map((slot) => `- ${slot.label}: ${slot.minutes} min`).join('\n')}`].join('\n\n')
}

const PrintView = ({ lesson }: { lesson: Lesson }) => (
  <article className="print-only font-sans text-[11pt] leading-relaxed text-black">
    <h1 className="font-serif text-[20pt] font-semibold">{lesson.title}</h1>
    <p className="mb-4">
      Texto-base: {formatRef(lesson.baseText)} · {lesson.duration} minutos
    </p>
    {lessonFields
      .filter((field) => field.key !== 'title' && lesson[field.key].trim().length > 0)
      .map((field) => (
        <section key={field.key} className="mb-3 break-inside-avoid">
          <h2 className="font-serif text-[13pt] font-semibold">{field.label}</h2>
          <p className="whitespace-pre-line">{lesson[field.key]}</p>
        </section>
      ))}
    <section className="break-inside-avoid">
      <h2 className="font-serif text-[13pt] font-semibold">Distribuição do tempo</h2>
      <ul>
        {timeDistribution(lesson.duration).map((slot) => (
          <li key={slot.label}>
            {slot.label}: {slot.minutes} min
          </li>
        ))}
      </ul>
    </section>
    <p className="mt-6 text-[9pt]">Preparado no Verbum. Citações bíblicas: Bíblia Livre (CC BY 3.0 BR).</p>
  </article>
)

const Editor = ({ initial, isNew }: { initial: Lesson; isNew: boolean }) => {
  const navigate = useNavigate()
  const { notify } = useToast()
  const [lesson, setLesson] = useState<Lesson>(initial)
  const [refInput, setRefInput] = useState(formatRef(initial.baseText))
  const [refError, setRefError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { isFavorite, toggle } = useFavoriteToggle('lesson', lesson.id, lesson.title)
  const slots = useMemo(() => timeDistribution(lesson.duration), [lesson.duration])

  const change = (key: LessonField, value: string) => {
    setLesson((current) => ({ ...current, [key]: value }))
    setDirty(true)
  }

  const save = async () => {
    const parsed = parseHumanRef(refInput)
    if (parsed === null) {
      setRefError('Referência não reconhecida.')
      return
    }
    setRefError(null)
    const next = { ...lesson, title: lesson.title.trim().length > 0 ? lesson.title.trim() : 'Estudo sem título', baseText: toRefString(parsed), updatedAt: Date.now() }
    setSaving(true)
    try {
      await db.lessons.put(next)
      setLesson(next)
      setDirty(false)
      notify({ tone: 'success', title: 'Estudo salvo' })
      if (isNew) navigate(paths.lesson(next.id), { replace: true })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
    } finally {
      setSaving(false)
    }
  }

  const print = () => {
    window.print()
  }

  return (
    <>
      <div className="no-print space-y-5">
        <PageHeader
          eyebrow={`Estudo · ${lessonSourceLabels[lesson.sourceType]}`}
          title={lesson.title.trim().length > 0 ? lesson.title : 'Novo estudo'}
          back={{ to: paths.lessons, label: 'Estudos' }}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button icon={Save} loading={saving} disabled={!dirty} onClick={() => void save()}>
                {dirty ? 'Salvar' : 'Salvo'}
              </Button>
              <Button variant="secondary" icon={Printer} onClick={print}>
                Exportar PDF
              </Button>
              <IconButton icon={FileDown} label="Baixar como texto (Markdown)" onClick={() => downloadText(`${lesson.title || 'estudo'}.md`, lessonMarkdown(lesson), 'text/markdown')} />
              {!isNew && (
                <>
                  <IconButton icon={Heart} label={isFavorite ? 'Remover dos favoritos' : 'Favoritar'} active={isFavorite} className={isFavorite ? 'text-danger' : undefined} onClick={() => void toggle()} />
                  <IconButton icon={Trash2} label="Excluir estudo" onClick={() => setConfirmDelete(true)} />
                </>
              )}
            </div>
          }
        />
        {isNew && (
          <Card tone="accent" className="text-sm">
            Rascunho montado com informações cadastradas e referenciadas. Revise, complete com suas próprias palavras e salve. Nada aqui foi gerado por inteligência artificial.
          </Card>
        )}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <Card className="space-y-4">
              <TextField label="Título" value={lesson.title} onChange={(event) => change('title', event.target.value)} />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <TextField
                    label="Texto-base"
                    value={refInput}
                    onChange={(event) => {
                      setRefInput(event.target.value)
                      setDirty(true)
                    }}
                    error={refError ?? undefined}
                  />
                </div>
                <Link to={refPath(lesson.baseText)} className="mb-0.5 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm text-accent hover:bg-accent-soft">
                  <BookOpen className="size-4" aria-hidden />
                  Ler
                </Link>
              </div>
            </Card>
            {lessonFields
              .filter((field) => field.key !== 'title')
              .map((field) => (
                <Card key={field.key}>
                  {field.multiline ? (
                    <TextArea label={field.label} rows={Math.min(12, Math.max(3, lesson[field.key].split('\n').length + 1))} value={lesson[field.key]} onChange={(event) => change(field.key, event.target.value)} />
                  ) : (
                    <TextField label={field.label} value={lesson[field.key]} onChange={(event) => change(field.key, event.target.value)} />
                  )}
                </Card>
              ))}
          </div>
          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <Card>
              <SectionTitle title="Duração" as="h3" />
              <Segmented
                label="Duração"
                value={String(lesson.duration)}
                onChange={(value) => {
                  setLesson({ ...lesson, duration: lessonDurations.find((item) => String(item) === value) ?? lesson.duration })
                  setDirty(true)
                }}
                options={lessonDurations.map((item) => ({ value: String(item), label: `${item}` }))}
              />
              <ul className="mt-4 space-y-2 text-sm">
                {slots.map((slot) => (
                  <li key={slot.label} className="flex items-center gap-2">
                    <Clock className="size-4 shrink-0 text-muted" aria-hidden />
                    <span className="flex-1">{slot.label}</span>
                    <span className="font-medium tabular-nums">{slot.minutes} min</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">Sugestão de distribuição. Ajuste conforme sua turma.</p>
            </Card>
            <Card tone="muted" className="flex gap-2 text-sm">
              <FileText className="size-4 shrink-0 text-muted" aria-hidden />
              Para salvar em PDF, use “Exportar PDF” e escolha “Salvar como PDF” na janela de impressão.
            </Card>
          </aside>
        </div>
        <ConfirmDialog
          open={confirmDelete}
          title="Excluir estudo?"
          message="O estudo será apagado deste dispositivo. Esta ação não pode ser desfeita."
          confirmLabel="Excluir"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() =>
            void Promise.all([db.lessons.delete(lesson.id), db.favorites.delete(`lesson:${lesson.id}`)])
              .then(() => navigate(paths.lessons, { replace: true }))
              .catch((error: unknown) => notify({ tone: 'error', title: 'Não foi possível excluir', description: describeStorageError(error) }))
          }
        />
      </div>
      <PrintView lesson={lesson} />
    </>
  )
}

const NewLesson = () => {
  const catalog = useCatalog()
  const [params] = useSearchParams()
  const draft = useMemo(() => {
    const type = sourceTypes.find((item) => item === params.get('tipo')) ?? 'free'
    const duration = lessonDurations.find((item) => String(item) === params.get('duracao')) ?? 50
    return buildLessonDraft(catalog, { type, id: params.get('id') ?? '' }, duration, createId('lesson'), Date.now())
  }, [catalog, params])
  return <Editor key={draft.id} initial={draft} isNew />
}

export const LessonEditorPage = () => {
  const { lessonId = 'nova' } = useParams()
  const isNew = lessonId === 'nova'
  const existing = useLiveQuery(async () => (isNew ? null : ((await db.lessons.get(lessonId)) ?? null)), [lessonId, isNew])
  if (isNew) return <NewLesson />
  if (existing === undefined) return <PageSkeleton />
  if (existing === null) return <EmptyState icon={Presentation} title="Estudo não encontrado" />
  return <Editor key={existing.id} initial={existing} isNew={false} />
}
