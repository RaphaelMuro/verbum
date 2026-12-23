import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/Field'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { RefLink } from '@/components/explore/RefLink'
import { useCatalog } from '@/hooks/useCatalog'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import { getBook, parseRef } from '@/utils/references'
import { translationLabel } from '@/data/passages/index'
import { PracticePanel } from '@/components/practice/PracticePanel'

export const VersesPage = () => {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const [theme, setTheme] = useState('')
  const verses = useMemo(() => {
    const term = normalizeText(query)
    return catalog.keyVerses
      .filter((verse) => (theme === '' || verse.theme === theme) && (term === '' || normalizeText(`${verse.text} ${verse.ref}`).includes(term)))
      .sort((a, b) => getBook(parseRef(a.ref).book).order - getBook(parseRef(b.ref).book).order)
  }, [catalog.keyVerses, query, theme])
  const themeOptions = [{ value: '', label: 'Todos os temas' }, ...catalog.themes.filter((item) => catalog.keyVerses.some((verse) => verse.theme === item.id)).map((item) => ({ value: item.id, label: item.name }))]
  return (
    <div>
      <PageHeader
        title="Versículos-chave"
        description={`Texto da ${translationLabel}. Ideal para memorização com repetição espaçada.`}
        back={{ to: paths.explore, label: 'Explorar' }}
      />
      <PracticePanel title="Versículos" filter={{ categories: ['verses'] }} quizKinds={['multiple-choice', 'true-false', 'complete-verse']} description="Inclui perguntas para completar o versículo." />
      <ListToolbar query={query} onQuery={setQuery} placeholder="Buscar palavra no versículo">
        <SelectField label="Tema" hideLabel value={theme} onChange={(event) => setTheme(event.target.value)} options={themeOptions} className="md:w-64" />
      </ListToolbar>
      <ResultCount count={verses.length} singular="versículo" plural="versículos" />
      <ul className="grid gap-3 md:grid-cols-2">
        {verses.map((verse) => (
          <li key={verse.ref} className="flex flex-col rounded-2xl border border-line bg-surface p-4">
            <p className="font-serif leading-relaxed">“{verse.text}”</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-sm">
              <RefLink refString={verse.ref} />
              <span className="text-muted">{catalog.themeById.get(verse.theme)?.name}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
