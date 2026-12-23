import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeftRight, GitCompareArrows } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge, Chip } from '@/components/ui/Badge'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState } from '@/components/ui/States'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { useCatalog } from '@/hooks/useCatalog'
import { connectionKindLabels } from '@/data/flashcards/worldCards'
import { formatRef, refBook } from '@/utils/references'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { ConnectionKind } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

type Direction = 'ot-nt' | 'nt-ot'

const kinds = Object.keys(connectionKindLabels) as ConnectionKind[]

export const explicitnessLabels = {
  stated: 'Afirmado no texto do Novo Testamento',
  interpretive: 'Interpretação teológica',
} as const

export const ConnectionsPage = () => {
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const direction: Direction = params.get('sentido') === 'nt-ot' ? 'nt-ot' : 'ot-nt'
  const kindParam = params.get('tipo')
  const kind = kinds.find((item) => item === kindParam) ?? null
  const explicitness = params.get('natureza')
  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  const items = useMemo(() => {
    const needle = normalizeText(query)
    const filtered = catalog.connections.filter((connection) => {
      if (kind !== null && connection.kind !== kind) return false
      if (explicitness !== null && connection.explicitness !== explicitness) return false
      if (needle.length === 0) return true
      return normalizeText(`${connection.title} ${connection.note} ${formatRef(connection.oldRef)} ${formatRef(connection.newRef)}`).includes(needle)
    })
    const orderOf = (ref: string) => catalog.bookById.get(refBook(ref))?.order ?? 0
    return [...filtered].sort((a, b) => (direction === 'ot-nt' ? orderOf(a.oldRef) - orderOf(b.oldRef) : orderOf(a.newRef) - orderOf(b.newRef)))
  }, [catalog, query, kind, explicitness, direction])

  return (
    <div>
      <PageHeader
        title="Antigo e Novo Testamento"
        back={{ to: paths.explore, label: 'Explorar' }}
      />
      <PracticePanel title="Conexões entre os Testamentos" filter={{ categories: ['connections'] }} quizKinds={['multiple-choice', 'true-false', 'match-prophecies']} description="Inclui perguntas para associar profecias às referências." />
      <ListToolbar query={query} onQuery={(value) => update('q', value)} placeholder="Buscar conexões">
        <Segmented
          label="Sentido"
          value={direction}
          onChange={(value) => update('sentido', value)}
          options={[
            { value: 'ot-nt', label: 'AT → NT' },
            { value: 'nt-ot', label: 'NT → AT' },
          ]}
        />
      </ListToolbar>
      <div className="mb-3 flex flex-wrap gap-1.5">
        <Chip selected={kind === null} onClick={() => update('tipo', null)}>
          Todos os tipos
        </Chip>
        {kinds.map((item) => (
          <Chip key={item} selected={kind === item} onClick={() => update('tipo', kind === item ? null : item)}>
            {connectionKindLabels[item]}
          </Chip>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        <Chip selected={explicitness === null} onClick={() => update('natureza', null)}>
          Qualquer natureza
        </Chip>
        <Chip selected={explicitness === 'stated'} onClick={() => update('natureza', explicitness === 'stated' ? null : 'stated')}>
          Afirmado no texto
        </Chip>
        <Chip selected={explicitness === 'interpretive'} onClick={() => update('natureza', explicitness === 'interpretive' ? null : 'interpretive')}>
          Interpretação teológica
        </Chip>
      </div>
      <ResultCount count={items.length} singular="conexão" plural="conexões" />
      {items.length === 0 ? (
        <EmptyState icon={GitCompareArrows} title="Nenhuma conexão encontrada" description="Ajuste a busca ou os filtros." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((connection) => {
            const first = direction === 'ot-nt' ? connection.oldRef : connection.newRef
            const second = direction === 'ot-nt' ? connection.newRef : connection.oldRef
            return (
              <li key={connection.id}>
                <Link to={paths.connection(connection.id)} className="block h-full rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="accent">{connectionKindLabels[connection.kind]}</Badge>
                    <Badge tone={connection.explicitness === 'stated' ? 'success' : 'warning'}>{connection.explicitness === 'stated' ? 'Afirmado no texto' : 'Interpretação'}</Badge>
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-semibold">{connection.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 font-serif text-accent">
                    {formatRef(first)}
                    <ArrowLeftRight className="size-4 text-muted" aria-hidden />
                    {formatRef(second)}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{connection.note}</p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
