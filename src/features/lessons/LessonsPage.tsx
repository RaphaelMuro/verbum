import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Presentation } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Segmented } from '@/components/ui/Segmented'
import { SelectField, TextField } from '@/components/ui/Field'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useCatalog } from '@/hooks/useCatalog'
import { db } from '@/services/database/db'
import { lessonDurations } from '@/services/lessons/lessonBuilder'
import { formatDateTime } from '@/utils/date'
import { formatRef, parseHumanRef, toRefString } from '@/utils/references'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { LessonDuration, LessonSourceType } from '@/types/progress'

export const lessonSourceLabels: Record<LessonSourceType, string> = {
  book: 'Livro',
  chapter: 'Capítulo',
  passage: 'Passagem',
  character: 'Personagem',
  theme: 'Tema',
  free: 'Em branco',
}

const NewLessonModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const catalog = useCatalog()
  const navigate = useNavigate()
  const [type, setType] = useState<LessonSourceType>('passage')
  const [bookId, setBookId] = useState<string>('gen')
  const [refInput, setRefInput] = useState('')
  const [characterQuery, setCharacterQuery] = useState('')
  const [characterId, setCharacterId] = useState('')
  const [themeId, setThemeId] = useState(catalog.themes[0]?.id ?? '')
  const [duration, setDuration] = useState<LessonDuration>(50)
  const [error, setError] = useState<string | null>(null)
  const characterMatches = characterQuery.trim().length < 2 ? [] : catalog.characters.filter((character) => normalizeText(character.name).includes(normalizeText(characterQuery))).slice(0, 6)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    let id = ''
    if (type === 'book') id = bookId
    if (type === 'theme') id = themeId
    if (type === 'character') id = characterId
    if (type === 'chapter' || type === 'passage') {
      const parsed = parseHumanRef(refInput)
      if (parsed === null || parsed.chapter === undefined) {
        setError('Referência não reconhecida. Ex.: Rute 1 ou João 3:1-21.')
        return
      }
      id = toRefString(type === 'chapter' ? { book: parsed.book, chapter: parsed.chapter } : parsed)
    }
    if (type !== 'free' && id === '') {
      setError('Escolha o conteúdo de origem.')
      return
    }
    navigate(`${paths.lesson('nova')}?tipo=${type}&id=${encodeURIComponent(id)}&duracao=${duration}`)
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo estudo" description="O rascunho é montado apenas com conteúdo cadastrado e referenciado no Verbum. Todos os campos ficam editáveis.">
      <form onSubmit={submit} className="space-y-4">
        <SelectField label="Ponto de partida" value={type} onChange={(event) => { setType((Object.keys(lessonSourceLabels) as LessonSourceType[]).find((item) => item === event.target.value) ?? 'free'); setError(null) }} options={(Object.keys(lessonSourceLabels) as LessonSourceType[]).map((value) => ({ value, label: lessonSourceLabels[value] }))} />
        {type === 'book' && <SelectField label="Livro" value={bookId} onChange={(event) => setBookId(event.target.value)} options={catalog.books.map((book) => ({ value: book.id, label: book.name }))} />}
        {(type === 'chapter' || type === 'passage') && <TextField label={type === 'chapter' ? 'Capítulo' : 'Passagem'} value={refInput} onChange={(event) => setRefInput(event.target.value)} placeholder={type === 'chapter' ? 'Ex.: Rute 1' : 'Ex.: João 3:1-21'} />}
        {type === 'theme' && <SelectField label="Tema" value={themeId} onChange={(event) => setThemeId(event.target.value)} options={catalog.themes.map((theme) => ({ value: theme.id, label: theme.name }))} />}
        {type === 'character' && (
          <div>
            <TextField label="Personagem" value={characterQuery} onChange={(event) => { setCharacterQuery(event.target.value); setCharacterId('') }} placeholder="Ex.: Neemias" hint={characterId === '' ? undefined : `Selecionado: ${catalog.characterById.get(characterId)?.name ?? ''}`} />
            {characterId === '' && characterMatches.length > 0 && (
              <ul className="mt-1 overflow-hidden rounded-xl border border-line">
                {characterMatches.map((character) => (
                  <li key={character.id}>
                    <button type="button" className="min-h-11 w-full px-3 text-left hover:bg-surface-2" onClick={() => { setCharacterId(character.id); setCharacterQuery(character.name) }}>
                      {character.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-medium">Duração da aula</p>
          <Segmented label="Duração" value={String(duration)} onChange={(value) => setDuration(lessonDurations.find((item) => String(item) === value) ?? 50)} options={lessonDurations.map((item) => ({ value: String(item), label: `${item} min` }))} />
        </div>
        {error !== null && <p className="text-sm text-danger" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Montar rascunho</Button>
        </div>
      </form>
    </Modal>
  )
}

export const LessonsPage = () => {
  const lessons = useLiveQuery(() => db.lessons.orderBy('updatedAt').reverse().toArray(), [])
  const [creating, setCreating] = useState(false)
  if (lessons === undefined) return <PageSkeleton />
  return (
    <div>
      <PageHeader
        title="Preparar aulas e pregações"
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            Novo estudo
          </Button>
        }
      />
      {lessons.length === 0 ? (
        <EmptyState icon={Presentation} title="Nenhum estudo salvo" description="Comece por uma passagem, um personagem ou um tema." action={<Button onClick={() => setCreating(true)}>Montar estudo</Button>} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <Link to={paths.lesson(lesson.id)} className="block h-full rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="accent">{lessonSourceLabels[lesson.sourceType]}</Badge>
                  <Badge>{lesson.duration} min</Badge>
                </div>
                <h2 className="mt-2 font-serif text-lg font-semibold">{lesson.title}</h2>
                <p className="text-sm text-accent">{formatRef(lesson.baseText)}</p>
                {lesson.objective.length > 0 && <p className="mt-1 line-clamp-2 text-sm text-muted">{lesson.objective}</p>}
                <p className="mt-2 text-xs text-muted">Editado em {formatDateTime(lesson.updatedAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <NewLessonModal key={creating ? 'open' : 'closed'} open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}
