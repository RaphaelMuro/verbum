import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Feather, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { SearchInput } from '@/components/ui/Field'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { NoteRow } from '@/components/notes/NoteRow'
import { db } from '@/services/database/db'
import { journalMoodLabels } from '@/services/notes/notes'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { JournalMood } from '@/types/progress'

const moods = Object.keys(journalMoodLabels) as JournalMood[]

const monthLabel = (time: number) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(time)

export const JournalPage = () => {
  const entries = useLiveQuery(() => db.notes.where('kind').equals('journal').toArray(), [])
  const [mood, setMood] = useState<JournalMood | null>(null)
  const [query, setQuery] = useState('')
  const grouped = useMemo(() => {
    const needle = normalizeText(query)
    const list = (entries ?? [])
      .filter((entry) => (mood === null || entry.journalMood === mood) && (needle.length === 0 || normalizeText(`${entry.title} ${entry.body}`).includes(needle)))
      .sort((a, b) => b.createdAt - a.createdAt)
    const groups = new Map<string, typeof list>()
    list.forEach((entry) => {
      const key = monthLabel(entry.createdAt)
      groups.set(key, [...(groups.get(key) ?? []), entry])
    })
    return [...groups.entries()]
  }, [entries, mood, query])

  if (entries === undefined) return <PageSkeleton />

  return (
    <div className="space-y-5">
      <PageHeader
        title="Diário de estudos"
        actions={
          <ButtonLink to={`${paths.note('nova')}?diario=1`} icon={Plus}>
            Nova entrada
          </ButtonLink>
        }
      />
      {entries.length === 0 ? (
        <EmptyState icon={Feather} title="Seu diário está em branco" description="Que tal registrar o que você aprendeu hoje?" action={<ButtonLink to={`${paths.note('nova')}?diario=1`}>Escrever a primeira entrada</ButtonLink>} />
      ) : (
        <>
          <SearchInput value={query} onChange={setQuery} placeholder="Pesquisar no diário" label="Pesquisar no diário" />
          <div className="flex flex-wrap gap-1.5">
            <Chip selected={mood === null} onClick={() => setMood(null)}>
              Todas
            </Chip>
            {moods.map((item) => (
              <Chip key={item} selected={mood === item} onClick={() => setMood(mood === item ? null : item)}>
                {journalMoodLabels[item]}
              </Chip>
            ))}
          </div>
          {grouped.length === 0 && <p className="text-sm text-muted">Nenhuma entrada com esses critérios.</p>}
          {grouped.map(([month, items]) => (
            <section key={month}>
              <h2 className="mb-2 text-sm font-semibold text-muted first-letter:uppercase">{month}</h2>
              <ul className="space-y-2">
                {items.map((entry) => (
                  <NoteRow key={entry.id} note={entry} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
