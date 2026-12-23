import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ExternalLink, Network, RotateCcw } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { SearchInput } from '@/components/ui/Field'
import { RefLink } from '@/components/explore/RefLink'
import { GraphCanvas } from '@/components/graph/GraphCanvas'
import { edgeColors, edgeDash, nodeColors, nodeIcons, nodePath } from '@/components/graph/graphStyle'
import { useCatalog } from '@/hooks/useCatalog'
import { nameScore } from '@/services/search/textMatch'
import {
  buildKnowledgeGraph,
  buildView,
  edgeGroupLabels,
  layoutGraph,
  nodeKey,
  nodeTypeLabels,
  otherEnd,
  type GraphEdgeGroup,
  type GraphNode,
  type GraphNodeType,
  type KnowledgeGraph,
} from '@/services/graph/knowledgeGraph'

const allNodeTypes = Object.keys(nodeTypeLabels) as GraphNodeType[]
const allGroups = Object.keys(edgeGroupLabels) as GraphEdgeGroup[]
const defaultFocus = nodeKey('character', 'davi')

const toggle = <T,>(set: Set<T>, value: T): Set<T> => {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

const NodeDetail = ({ graph, node, onFocus, onExpand, expanded }: { graph: KnowledgeGraph; node: GraphNode; onFocus: () => void; onExpand: () => void; expanded: boolean }) => {
  const Icon = nodeIcons[node.type]
  const edges = graph.adjacency.get(node.id) ?? []
  const grouped = allGroups
    .map((group) => ({ group, items: edges.filter((edge) => edge.group === group) }))
    .filter((entry) => entry.items.length > 0)
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: nodeColors[node.type] }}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{nodeTypeLabels[node.type]}</p>
          <h2 className="font-serif text-lg leading-tight font-semibold">{node.label}</h2>
          <p className="text-sm text-muted">{edges.length} conexões</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink to={nodePath(node)} size="sm" icon={ExternalLink}>
          Abrir ficha
        </ButtonLink>
        <Button size="sm" variant="secondary" onClick={onFocus}>
          Centralizar
        </Button>
        <Button size="sm" variant="secondary" onClick={onExpand} disabled={expanded}>
          {expanded ? 'Expandido' : 'Expandir conexões'}
        </Button>
      </div>
      <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1 lg:max-h-[420px]">
        {grouped.map(({ group, items }) => (
          <div key={group}>
            <p className="mb-1 text-sm font-semibold text-muted">{edgeGroupLabels[group]}</p>
            <ul className="space-y-1">
              {items.slice(0, 40).map((edge) => {
                const other = graph.nodes.get(otherEnd(edge, node.id))
                if (other === undefined) return null
                const outgoing = edge.source === node.id
                return (
                  <li key={edge.id} className="flex flex-wrap items-baseline justify-between gap-x-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">
                    <span>
                      <span className="text-muted">{outgoing ? edge.label : `← ${edge.label}`} </span>
                      <Link to={nodePath(other)} className="font-medium hover:underline">
                        {other.label}
                      </Link>
                    </span>
                    <RefLink refString={edge.ref} short className="text-xs" />
                  </li>
                )
              })}
            </ul>
            {items.length > 40 && <p className="px-2 text-xs text-muted">+{items.length - 40} conexões</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

export const GraphPage = () => {
  const catalog = useCatalog()
  const graph = useMemo(() => buildKnowledgeGraph(catalog), [catalog])
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const requested = params.get('foco') ?? defaultFocus
  const focus = graph.nodes.has(requested) ? requested : defaultFocus
  const [expanded, setExpanded] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [nodeTypes, setNodeTypes] = useState<Set<GraphNodeType>>(() => new Set(allNodeTypes))
  const [groups, setGroups] = useState<Set<GraphEdgeGroup>>(() => new Set(allGroups.filter((group) => group !== 'appears')))
  const [query, setQuery] = useState('')

  const view = useMemo(() => buildView(graph, focus, { expanded, nodeTypes, groups, limitPerNode: 18 }), [graph, focus, expanded, nodeTypes, groups])
  const positions = useMemo(() => layoutGraph(view, focus), [view, focus])

  const matches = useMemo(() => {
    if (query.trim().length < 2) return []
    return [...graph.nodes.values()]
      .map((node) => ({ node, score: nameScore(query, node.label) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((entry) => entry.node)
  }, [graph, query])

  const changeFocus = (id: string) => {
    setParams({ foco: id })
    setExpanded([])
    setSelected(null)
    setQuery('')
  }

  const selectedNode = graph.nodes.get(selected ?? focus)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Mapa de conhecimento"
        back={{ to: '/explorar', label: 'Explorar' }}
      />
      <div className="relative">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar no mapa: Davi, Jerusalém, Êxodo…" label="Buscar no mapa" />
        {matches.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-lift)]">
            {matches.map((node) => {
              const Icon = nodeIcons[node.type]
              return (
                <li key={node.id}>
                  <button type="button" onClick={() => changeFocus(node.id)} className="flex min-h-11 w-full items-center gap-3 px-3 text-left hover:bg-surface-2">
                    <Icon className="size-4 text-muted" aria-hidden />
                    <span className="flex-1 font-medium">{node.label}</span>
                    <span className="text-xs text-muted">{nodeTypeLabels[node.type]}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipos de elemento">
        {allNodeTypes.map((type) => (
          <Chip key={type} selected={nodeTypes.has(type)} onClick={() => setNodeTypes(toggle(nodeTypes, type))}>
            <span className="mr-1.5 inline-block size-2.5 rounded-full ring-2 ring-surface" style={{ background: nodeColors[type] }} aria-hidden />
            {nodeTypeLabels[type]}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipos de relação">
        {allGroups.map((group) => (
          <Chip key={group} selected={groups.has(group)} onClick={() => setGroups(toggle(groups, group))}>
            <svg width="18" height="6" className="mr-1.5 rounded-sm bg-surface" aria-hidden>
              <line x1="0" y1="3" x2="18" y2="3" stroke={edgeColors[group]} strokeWidth="2" strokeDasharray={edgeDash[group]} />
            </svg>
            {edgeGroupLabels[group]}
          </Chip>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="h-[60vh] lg:h-[640px]">
          <GraphCanvas
            view={view}
            positions={positions}
            focus={focus}
            selected={selected}
            onSelect={(node) => setSelected(node.id === selected ? null : node.id)}
            onOpen={(node) => navigate(nodePath(node))}
          />
        </div>
        <Card>
          {selectedNode === undefined ? null : (
            <NodeDetail
              graph={graph}
              node={selectedNode}
              expanded={selectedNode.id === focus || expanded.includes(selectedNode.id)}
              onFocus={() => changeFocus(selectedNode.id)}
              onExpand={() => setExpanded((current) => [...current, selectedNode.id])}
            />
          )}
        </Card>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <Network className="size-4" aria-hidden />
        <span>
          {view.nodes.length} elementos e {view.edges.length} ligações visíveis
          {view.hiddenCount > 0 ? ` · ${view.hiddenCount} conexões ocultas (use Expandir ou os filtros)` : ''}
        </span>
        {(expanded.length > 0 || selected !== null) && (
          <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => { setExpanded([]); setSelected(null) }}>
            Recolher
          </Button>
        )}
        <span className="w-full text-xs">Toque para selecionar, toque duplo ou Enter para abrir a ficha. Arraste para mover, use a roda ou pinça para zoom.</span>
      </div>
    </div>
  )
}
