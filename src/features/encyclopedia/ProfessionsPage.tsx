import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { RefLink } from '@/components/explore/RefLink'
import { useCatalog } from '@/hooks/useCatalog'
import { shortName } from '@/utils/text'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { Character, Occupation, OccupationKind } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

const kindLabels: Record<OccupationKind, string> = { profession: 'Profissões', office: 'Cargos', religious: 'Funções religiosas', social: 'Condição social' }

export const ProfessionsPage = () => {
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const kind = (params.get('tipo') ?? 'all') as 'all' | OccupationKind
  const entries = useMemo(() => {
    const term = normalizeText(query)
    const rows: Array<{ character: Character; occupation: Occupation }> = catalog.characters.flatMap((character) => (character.occupations ?? []).map((occupation) => ({ character, occupation })))
    return rows
      .filter(({ character, occupation }) => (kind === 'all' || occupation.kind === kind) && (term === '' || normalizeText(`${occupation.label} ${character.name}`).includes(term)))
      .sort((a, b) => a.occupation.label.localeCompare(b.occupation.label, 'pt-BR'))
  }, [catalog.characters, query, kind])
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === '' || value === 'all') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  return (
    <div>
      <PageHeader
        title="Profissões e cargos"
        back={{ to: paths.explore, label: 'Explorar' }}
      />
      <PracticePanel title="Profissões e cargos" filter={{ categories: ['professions'] }} quizKinds={['multiple-choice', 'true-false', 'match-professions']} description="Inclui perguntas para associar personagens às profissões." />
      <ListToolbar query={query} onQuery={(value) => update('q', value)} placeholder="Buscar ocupação ou personagem">
        <Segmented label="Tipo" value={kind} onChange={(value) => update('tipo', value)} options={[{ value: 'all' as const, label: 'Todas' }, ...(Object.keys(kindLabels) as OccupationKind[]).map((value) => ({ value, label: kindLabels[value] }))]} />
      </ListToolbar>
      <ResultCount count={entries.length} singular="registro" plural="registros" />
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {entries.map(({ character, occupation }) => (
          <li key={`${character.id}-${occupation.label}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{occupation.label}</span>
              <Link to={paths.character(character.id)} className="text-sm text-muted hover:text-ink hover:underline">
                {shortName(character.name)}
              </Link>
            </span>
            <RefLink refString={occupation.ref} short className="text-sm" />
          </li>
        ))}
      </ul>
    </div>
  )
}
