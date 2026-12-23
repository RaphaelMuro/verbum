import { Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { SearchInput } from '@/components/ui/Field'
import { LoadingBlock } from '@/components/ui/States'
import { useSearch } from '@/hooks/useSearch'
import { IntentPanel, SearchHitList } from '@/components/search/SearchResultsList'
import { paths } from '@/routes/paths'

export const searchExamples = ['Quem era o pai de Samuel?', 'Todos os reis de Israel', 'Profetas durante o reinado de Acabe', 'Pessoas que eram pescadoras', 'Mulheres na genealogia de Jesus', 'Versículos sobre autoridade', 'Quem era Aitofel?', 'João 3:16']

const PaletteResults = ({ query, onClose, setQuery }: { query: string; onClose: () => void; setQuery: (value: string) => void }) => {
  const results = useSearch(query, 12)
  const navigate = useNavigate()
  if (results.query.length < 2)
    return (
      <div>
        <p className="mb-2 text-sm font-semibold text-muted">Experimente</p>
        <div className="flex flex-wrap gap-2">
          {searchExamples.map((example) => (
            <button key={example} type="button" onClick={() => setQuery(example)} className="min-h-10 rounded-full border border-line px-3.5 text-sm hover:border-line-strong">
              {example}
            </button>
          ))}
        </div>
      </div>
    )
  return (
    <div className="space-y-4">
      {results.intent !== null && <IntentPanel intent={results.intent} onNavigate={onClose} />}
      {results.hits.length === 0 && results.intent === null ? <p className="py-6 text-center text-sm text-muted">Nada encontrado para “{results.query}”.</p> : <SearchHitList hits={results.hits} onNavigate={onClose} />}
      <button
        type="button"
        onClick={() => {
          navigate(paths.searchQuery(query))
          onClose()
        }}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink"
      >
        Ver todos os resultados
        <ArrowRight size={16} aria-hidden />
      </button>
    </div>
  )
}

export const SearchPalette = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  return (
    <Modal open={open} onClose={onClose} title="Buscar no Verbum" description="Personagens, livros, versículos, temas, anotações e perguntas como “Quem era o pai de Samuel?”" size="lg">
      <div className="space-y-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="O que você procura?"
          label="Buscar"
          autoFocus
          onKeyDown={(event) => {
            if (event.key === 'Enter' && query.trim().length >= 2) {
              navigate(paths.searchQuery(query))
              onClose()
            }
          }}
        />
        <Suspense fallback={<LoadingBlock label="Preparando a busca…" />}>
          <PaletteResults query={query} onClose={onClose} setQuery={setQuery} />
        </Suspense>
      </div>
    </Modal>
  )
}
