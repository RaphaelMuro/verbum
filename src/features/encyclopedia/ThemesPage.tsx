import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { ListToolbar } from '@/components/explore/FilterableList'
import { useCatalog } from '@/hooks/useCatalog'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import { PracticePanel } from '@/components/practice/PracticePanel'

export const ThemesPage = () => {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const themes = useMemo(() => {
    const term = normalizeText(query)
    return catalog.themes.filter((theme) => term === '' || normalizeText(`${theme.name} ${theme.description} ${theme.keywords.join(' ')}`).includes(term)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [catalog.themes, query])
  return (
    <div>
      <PageHeader title="Temas bíblicos" back={{ to: paths.explore, label: 'Explorar' }} />
      <PracticePanel title="Temas" filter={{ categories: ['verses'] }} quizKinds={['multiple-choice', 'true-false', 'complete-verse']} description="Versículos-chave dos temas, em flashcards ou quiz." />
      <ListToolbar query={query} onQuery={setQuery} placeholder="Buscar tema ou palavra-chave" />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {themes.map((theme) => {
          const verses = catalog.keyVerses.filter((verse) => verse.theme === theme.id).length
          return (
            <li key={theme.id}>
              <Link to={paths.theme(theme.id)} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-soft)] hover:border-line-strong">
                <span className="font-serif text-lg font-semibold">{theme.name}</span>
                <span className="mt-1 text-sm text-muted">{theme.description}</span>
                <span className="mt-auto pt-3 text-xs text-muted">
                  {theme.refs.length} passagens · {verses} versículos para memorizar
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
