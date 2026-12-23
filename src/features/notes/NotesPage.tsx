import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Feather, NotebookPen, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { SelectField } from '@/components/ui/Field'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { NoteRow } from '@/components/notes/NoteRow'
import { db } from '@/services/database/db'
import { noteTargetLabels } from '@/services/notes/notes'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { NoteTargetType } from '@/types/progress'

export const NotesPage = () => {
  const notes = useLiveQuery(() => db.notes.where('kind').equals('note').toArray(), [])
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const category = params.get('categoria') ?? ''
  const tag = params.get('tag') ?? ''
  const target = params.get('alvo') ?? ''
  const favorites = params.get('favoritas') === '1'
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === '') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  const facets = useMemo(() => {
    const list = notes ?? []
    return {
      categories: [...new Set(list.map((note) => note.category).filter((value) => value.length > 0))].sort(),
      tags: [...new Set(list.flatMap((note) => note.tags))].sort(),
      targets: [...new Set(list.map((note) => note.target?.type).filter((value): value is NoteTargetType => value !== undefined))],
    }
  }, [notes])
  const filtered = useMemo(() => {
    const needle = normalizeText(query)
    return (notes ?? [])
      .filter((note) => {
        if (favorites && !note.favorite) return false
        if (category !== '' && note.category !== category) return false
        if (tag !== '' && !note.tags.includes(tag)) return false
        if (target !== '' && note.target?.type !== target) return false
        return needle.length === 0 || normalizeText(`${note.title} ${note.body} ${note.tags.join(' ')} ${note.target?.label ?? ''}`).includes(needle)
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }, [notes, query, category, tag, target, favorites])

  if (notes === undefined) return <PageSkeleton />

  return (
    <div>
      <PageHeader
        title="Anotações"
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={paths.note('nova')} icon={Plus}>
              Nova anotação
            </ButtonLink>
            <ButtonLink to={paths.journal} variant="secondary" icon={Feather}>
              Diário
            </ButtonLink>
          </div>
        }
      />
      {notes.length === 0 ? (
        <EmptyState icon={NotebookPen} title="Nenhuma anotação" description="Anote a partir de qualquer versículo, personagem ou cartão, ou comece uma nota livre." action={<ButtonLink to={paths.note('nova')}>Escrever</ButtonLink>} />
      ) : (
        <>
          <ListToolbar query={query} onQuery={(value) => update('q', value)} placeholder="Pesquisar anotações" />
          <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-3">
            <SelectField label="Categoria" value={category} onChange={(event) => update('categoria', event.target.value)} options={[{ value: '', label: 'Todas' }, ...facets.categories.map((value) => ({ value, label: value }))]} />
            <SelectField label="Ligada a" value={target} onChange={(event) => update('alvo', event.target.value)} options={[{ value: '', label: 'Qualquer' }, ...facets.targets.map((value) => ({ value, label: noteTargetLabels[value] }))]} />
            <SelectField label="Etiqueta" value={tag} onChange={(event) => update('tag', event.target.value)} options={[{ value: '', label: 'Todas' }, ...facets.tags.map((value) => ({ value, label: `#${value}` }))]} />
          </div>
          <div className="mb-4">
            <Chip selected={favorites} onClick={() => update('favoritas', favorites ? '' : '1')}>
              Somente favoritas
            </Chip>
          </div>
          <ResultCount count={filtered.length} singular="anotação" plural="anotações" />
          <ul className="space-y-2">
            {filtered.map((note) => (
              <NoteRow key={note.id} note={note} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
