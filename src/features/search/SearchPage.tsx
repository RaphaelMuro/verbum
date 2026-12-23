import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { SearchX } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Chip } from '@/components/ui/Badge'
import { SearchInput } from '@/components/ui/Field'
import { EmptyState, LoadingBlock } from '@/components/ui/States'
import { IntentPanel, SearchHitList } from '@/components/search/SearchResultsList'
import { searchExamples } from '@/components/search/SearchPalette'
import { useSearch } from '@/hooks/useSearch'
import { searchTypeLabels, type SearchEntryType } from '@/services/search/searchIndex'

export const SearchPage = () => {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [type, setType] = useState<SearchEntryType | null>(null)
  const results = useSearch(query, 120)
  const types = useMemo(() => [...new Set(results.hits.map((hit) => hit.entry.type))], [results.hits])
  const hits = type === null ? results.hits : results.hits.filter((hit) => hit.entry.type === type)
  const setQuery = (value: string) => {
    setType(null)
    setParams(value.length === 0 ? {} : { q: value }, { replace: true })
  }
  return (
    <div className="space-y-5">
      <PageHeader title="Pesquisa" />
      <SearchInput value={query} onChange={setQuery} placeholder="O que você procura?" label="Pesquisar" autoFocus />
      {results.query.length < 2 ? (
        <div className="flex flex-wrap gap-2">
          {searchExamples.map((example) => (
            <Chip key={example} selected={false} onClick={() => setQuery(example)}>
              {example}
            </Chip>
          ))}
        </div>
      ) : (
        <>
          {results.pending && <LoadingBlock label="Pesquisando…" />}
          {results.intent !== null && <IntentPanel intent={results.intent} />}
          {types.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <Chip selected={type === null} onClick={() => setType(null)}>
                Tudo ({results.hits.length})
              </Chip>
              {types.map((item) => (
                <Chip key={item} selected={type === item} onClick={() => setType(type === item ? null : item)}>
                  {searchTypeLabels[item]} ({results.hits.filter((hit) => hit.entry.type === item).length})
                </Chip>
              ))}
            </div>
          )}
          {!results.pending && hits.length === 0 && results.intent === null ? <EmptyState icon={SearchX} title={`Nada encontrado para “${results.query}”`} description="Tente outro termo, um nome próprio ou uma referência como João 3:16." /> : <SearchHitList hits={hits} />}
        </>
      )}
    </div>
  )
}
