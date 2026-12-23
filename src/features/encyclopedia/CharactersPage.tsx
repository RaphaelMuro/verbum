import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { SearchInput } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { Chip, Badge } from '@/components/ui/Badge'
import { SelectField } from '@/components/ui/Field'
import { useCatalog } from '@/hooks/useCatalog'
import { roleFilters, roleLabels } from '@/features/encyclopedia/roles'
import { reigns, kingdomLabels, type Kingdom } from '@/data/characters/kingdoms'
import { getBook, parseRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { Character } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

type SortKey = 'biblical' | 'name' | 'fame'

const biblicalOrder = (character: Character): number => {
  const parsed = parseRef(character.introducedIn)
  return getBook(parsed.book).order * 10_000 + (parsed.chapter ?? 0) * 100 + (parsed.verse ?? 0) / 100
}

export const CharactersPage = () => {
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const role = params.get('papel') ?? ''
  const testament = (params.get('testamento') ?? 'both') as 'both' | 'old' | 'new'
  const gender = params.get('genero') ?? ''
  const fame = params.get('fama') ?? ''
  const kingdom = params.get('reino') ?? ''
  const sort = (params.get('ordem') ?? 'biblical') as SortKey
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === '' || value === 'both') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  const filtered = useMemo(() => {
    const term = normalizeText(query)
    const roles = roleFilters.find((item) => item.value === role)?.roles
    const list = catalog.characters.filter((character) => {
      if (testament !== 'both' && !character.testament.includes(testament)) return false
      if (roles !== undefined && !character.roles.some((item) => roles.includes(item))) return false
      if (gender !== '' && character.gender !== gender) return false
      if (fame !== '' && character.fame !== fame) return false
      if (kingdom !== '' && reigns[character.id]?.kingdom !== kingdom) return false
      if (term !== '') {
        const haystack = normalizeText(`${character.name} ${(character.alternateNames ?? []).map((alias) => alias.text).join(' ')} ${character.summary}`)
        if (!haystack.includes(term)) return false
      }
      return true
    })
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    if (sort === 'fame') return [...list].sort((a, b) => Number(a.fame === 'lesser-known') - Number(b.fame === 'lesser-known') || a.name.localeCompare(b.name, 'pt-BR'))
    return [...list].sort((a, b) => biblicalOrder(a) - biblicalOrder(b))
  }, [catalog.characters, query, role, testament, gender, fame, kingdom, sort])

  const practiceCardIds = useMemo(() => {
    const ids = new Set(filtered.map((character) => character.id))
    return catalog.cards.filter((card) => card.entity?.type === 'character' && ids.has(card.entity.id)).map((card) => card.id)
  }, [catalog.cards, filtered])

  return (
    <div>
      <PageHeader title="Personagens" back={{ to: paths.explore, label: 'Explorar' }} />
      <PracticePanel title={roleFilters.find((item) => item.value === role)?.label ?? 'Personagens'} filter={{ cardIds: practiceCardIds }} description="As perguntas seguem os filtros escolhidos abaixo." />
      <div className="space-y-3">
        <SearchInput value={query} onChange={(value) => update('q', value)} placeholder="Buscar por nome, apelido ou descrição" label="Buscar personagem" />
        <div className="flex flex-col gap-3 lg:flex-row">
          <Segmented label="Testamento" value={testament} onChange={(value) => update('testamento', value)} options={[{ value: 'both', label: 'Ambos' }, { value: 'old', label: 'Antigo' }, { value: 'new', label: 'Novo' }]} className="lg:w-80" />
          <div className="grid flex-1 grid-cols-3 gap-2">
            <SelectField label="Gênero" hideLabel value={gender} onChange={(event) => update('genero', event.target.value)} options={[{ value: '', label: 'Homens e mulheres' }, { value: 'male', label: 'Homens' }, { value: 'female', label: 'Mulheres' }]} />
            <SelectField label="Destaque" hideLabel value={fame} onChange={(event) => update('fama', event.target.value)} options={[{ value: '', label: 'Todos' }, { value: 'well-known', label: 'Mais conhecidos' }, { value: 'lesser-known', label: 'Pouco conhecidos' }]} />
            <SelectField label="Ordenar" hideLabel value={sort} onChange={(event) => update('ordem', event.target.value)} options={[{ value: 'biblical', label: 'Ordem bíblica' }, { value: 'name', label: 'A–Z' }, { value: 'fame', label: 'Mais conhecidos' }]} />
          </div>
        </div>
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip selected={role === ''} onClick={() => update('papel', '')}>
            Todos
          </Chip>
          {roleFilters.map((item) => (
            <Chip key={item.value} selected={role === item.value} onClick={() => update('papel', item.value)} className="shrink-0">
              {item.label}
            </Chip>
          ))}
        </div>
        {role === 'king' && (
          <div className="flex flex-wrap gap-2">
            {(['', 'united', 'israel', 'judah'] as const).map((value) => (
              <Chip key={value} selected={kingdom === value} onClick={() => update('reino', value)}>
                {value === '' ? 'Todos os reinos' : kingdomLabels[value as Kingdom]}
              </Chip>
            ))}
          </div>
        )}
      </div>
      <p className="mt-5 mb-3 text-sm text-muted">{filtered.length} {filtered.length === 1 ? 'personagem' : 'personagens'}</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((character) => (
          <li key={character.id}>
            <Link to={paths.character(character.id)} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:border-line-strong">
              <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <span className="min-w-0 font-serif text-lg font-semibold wrap-break-word">{character.name}</span>
                {character.fame === 'lesser-known' && <Badge>Pouco conhecido</Badge>}
              </span>
              <span className="mt-1 line-clamp-2 text-sm text-muted">{character.summary}</span>
              <span className="mt-auto flex flex-wrap gap-1.5 pt-3">
                {character.roles.slice(0, 3).map((item) => (
                  <Badge key={item} tone="accent">
                    {roleLabels[item]}
                  </Badge>
                ))}
                {reigns[character.id] !== undefined && <Badge tone="info">{kingdomLabels[reigns[character.id]!.kingdom]}</Badge>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && <p className="py-10 text-center text-muted">Nenhum personagem com esses filtros.</p>}
    </div>
  )
}
