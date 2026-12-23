import type { ContentCatalog } from '@/data/catalog'
import type { BookId, FamilyRelationType, LinkKind, RefString } from '@/types/content'
import { refBook } from '@/utils/references'

export type GraphNodeType = 'character' | 'book' | 'event' | 'place' | 'theme'

export type GraphEdgeGroup = 'family' | 'relationship' | 'appears' | 'event' | 'location' | 'theme' | 'testaments'

export interface GraphNode {
  id: string
  type: GraphNodeType
  label: string
  entityId: string
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  group: GraphEdgeGroup
  label: string
  ref: RefString
}

export interface KnowledgeGraph {
  nodes: Map<string, GraphNode>
  edges: GraphEdge[]
  adjacency: Map<string, GraphEdge[]>
}

export const nodeTypeLabels: Record<GraphNodeType, string> = {
  character: 'Personagens',
  book: 'Livros',
  event: 'Acontecimentos',
  place: 'Lugares',
  theme: 'Temas',
}

export const edgeGroupLabels: Record<GraphEdgeGroup, string> = {
  family: 'Família',
  relationship: 'Relacionamentos',
  appears: 'Aparece no livro',
  event: 'Participa do acontecimento',
  location: 'Local',
  theme: 'Tema',
  testaments: 'Antigo ↔ Novo Testamento',
}

const familyLabels: Record<FamilyRelationType, string> = {
  parent: 'pai ou mãe de',
  spouse: 'cônjuge de',
  sibling: 'irmão ou irmã de',
  'adoptive-parent': 'pai adotivo de',
  ancestor: 'ancestral de',
  'in-law': 'parente por casamento de',
  kin: 'parente de',
}

export const linkKindLabels: Record<LinkKind, string> = {
  mentor: 'mentor',
  friend: 'amizade',
  enemy: 'inimizade',
  'servant-of': 'serviço',
  anointed: 'unção',
  confronted: 'confronto',
  companion: 'companhia',
  successor: 'sucessão',
  contemporary: 'contemporâneos',
  killed: 'morte',
}

export const nodeKey = (type: GraphNodeType, entityId: string): string => `${type}:${entityId}`

export const buildKnowledgeGraph = (catalog: ContentCatalog): KnowledgeGraph => {
  const nodes = new Map<string, GraphNode>()
  const edges: GraphEdge[] = []
  const seen = new Set<string>()
  const addNode = (type: GraphNodeType, entityId: string, label: string): string => {
    const id = nodeKey(type, entityId)
    if (!nodes.has(id)) nodes.set(id, { id, type, label, entityId })
    return id
  }
  const addEdge = (source: string, target: string, group: GraphEdgeGroup, label: string, ref: RefString): void => {
    if (source === target) return
    const pair = [source, target].sort().join('|')
    const key = `${pair}|${group}|${label}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ id: key, source, target, group, label, ref })
  }
  const bookNode = (book: BookId): string | null => {
    const found = catalog.bookById.get(book)
    return found === undefined ? null : addNode('book', found.id, found.name)
  }
  for (const book of catalog.books) addNode('book', book.id, book.name)
  for (const character of catalog.characters) {
    const id = addNode('character', character.id, character.name)
    const mentions = [character.introducedIn, character.firstMention, character.lastMention].filter((ref): ref is RefString => ref !== undefined)
    for (const ref of mentions) {
      const target = bookNode(refBook(ref))
      if (target !== null) addEdge(id, target, 'appears', 'aparece em', ref)
    }
  }
  for (const relation of catalog.relations) {
    const from = catalog.characterById.get(relation.from)
    const to = catalog.characterById.get(relation.to)
    if (from === undefined || to === undefined) continue
    addEdge(nodeKey('character', from.id), nodeKey('character', to.id), 'family', familyLabels[relation.type], relation.ref)
  }
  for (const link of catalog.links) {
    if (!catalog.characterById.has(link.from) || !catalog.characterById.has(link.to)) continue
    addEdge(nodeKey('character', link.from), nodeKey('character', link.to), 'relationship', link.label, link.ref)
  }
  for (const place of catalog.places) addNode('place', place.id, place.name)
  for (const event of catalog.events) {
    const id = addNode('event', event.id, event.title)
    const ref = event.refs[0]
    if (ref === undefined) continue
    for (const characterId of event.characters) {
      if (catalog.characterById.has(characterId)) addEdge(id, nodeKey('character', characterId), 'event', 'participa', ref)
    }
    for (const placeId of event.places) {
      if (catalog.placeById.has(placeId)) addEdge(id, nodeKey('place', placeId), 'location', 'ocorre em', ref)
    }
    for (const eventRef of event.refs) {
      const target = bookNode(refBook(eventRef))
      if (target !== null) addEdge(id, target, 'appears', 'narrado em', eventRef)
    }
  }
  for (const theme of catalog.themes) {
    const id = addNode('theme', theme.id, theme.name)
    for (const ref of theme.refs) {
      const target = bookNode(refBook(ref))
      if (target !== null) addEdge(id, target, 'theme', 'tratado em', ref)
    }
  }
  for (const connection of catalog.connections) {
    const oldBook = bookNode(refBook(connection.oldRef))
    const newBook = bookNode(refBook(connection.newRef))
    if (oldBook !== null && newBook !== null) addEdge(oldBook, newBook, 'testaments', connection.title, connection.newRef)
  }
  const adjacency = new Map<string, GraphEdge[]>()
  for (const edge of edges) {
    for (const end of [edge.source, edge.target]) {
      const list = adjacency.get(end)
      if (list === undefined) adjacency.set(end, [edge])
      else list.push(edge)
    }
  }
  return { nodes, edges, adjacency }
}

export const otherEnd = (edge: GraphEdge, nodeId: string): string => (edge.source === nodeId ? edge.target : edge.source)

export interface GraphView {
  nodes: GraphNode[]
  edges: GraphEdge[]
  hiddenCount: number
}

export interface ViewOptions {
  expanded: string[]
  nodeTypes: Set<GraphNodeType>
  groups: Set<GraphEdgeGroup>
  limitPerNode: number
}

export const buildView = (graph: KnowledgeGraph, focus: string, options: ViewOptions): GraphView => {
  const included = new Set<string>([focus])
  const edges = new Map<string, GraphEdge>()
  let hiddenCount = 0
  const sources = [focus, ...options.expanded.filter((id) => id !== focus)]
  for (const source of sources) {
    if (!included.has(source)) continue
    const candidates = (graph.adjacency.get(source) ?? []).filter((edge) => {
      if (!options.groups.has(edge.group)) return false
      const node = graph.nodes.get(otherEnd(edge, source))
      return node !== undefined && options.nodeTypes.has(node.type)
    })
    const ranked = [...candidates].sort((a, b) => groupPriority[a.group] - groupPriority[b.group])
    ranked.forEach((edge, index) => {
      const other = otherEnd(edge, source)
      if (index >= options.limitPerNode && !included.has(other)) {
        hiddenCount += 1
        return
      }
      included.add(other)
      edges.set(edge.id, edge)
    })
  }
  for (const edge of graph.edges) {
    if (included.has(edge.source) && included.has(edge.target) && options.groups.has(edge.group)) edges.set(edge.id, edge)
  }
  const nodes = [...included].map((id) => graph.nodes.get(id)).filter((node): node is GraphNode => node !== undefined)
  return { nodes, edges: [...edges.values()], hiddenCount }
}

const groupPriority: Record<GraphEdgeGroup, number> = {
  family: 0,
  relationship: 1,
  event: 2,
  location: 3,
  testaments: 4,
  theme: 5,
  appears: 6,
}

export interface Point {
  x: number
  y: number
}

export const layoutGraph = (view: GraphView, focus: string, iterations = 220): Map<string, Point> => {
  const positions = new Map<string, Point>()
  const count = view.nodes.length
  view.nodes.forEach((node, index) => {
    if (node.id === focus) positions.set(node.id, { x: 0, y: 0 })
    else {
      const angle = (index / Math.max(1, count - 1)) * Math.PI * 2
      const radius = 180 + (index % 3) * 60
      positions.set(node.id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius })
    }
  })
  const ids = view.nodes.map((node) => node.id)
  const ideal = 140
  for (let step = 0; step < iterations; step += 1) {
    const cooling = 1 - step / iterations
    const forces = new Map<string, Point>(ids.map((id) => [id, { x: 0, y: 0 }]))
    for (let i = 0; i < ids.length; i += 1) {
      const a = positions.get(ids[i] ?? '')
      const forceA = forces.get(ids[i] ?? '')
      if (a === undefined || forceA === undefined) continue
      for (let j = i + 1; j < ids.length; j += 1) {
        const b = positions.get(ids[j] ?? '')
        const forceB = forces.get(ids[j] ?? '')
        if (b === undefined || forceB === undefined) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        const distanceSquared = Math.max(dx * dx + dy * dy, 100)
        const repulsion = (ideal * ideal) / distanceSquared
        forceA.x += dx * repulsion * 0.05
        forceA.y += dy * repulsion * 0.05
        forceB.x -= dx * repulsion * 0.05
        forceB.y -= dy * repulsion * 0.05
      }
    }
    for (const edge of view.edges) {
      const a = positions.get(edge.source)
      const b = positions.get(edge.target)
      const forceA = forces.get(edge.source)
      const forceB = forces.get(edge.target)
      if (a === undefined || b === undefined || forceA === undefined || forceB === undefined) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1)
      const pull = (distance - ideal) / distance * 0.06
      forceA.x += dx * pull
      forceA.y += dy * pull
      forceB.x -= dx * pull
      forceB.y -= dy * pull
    }
    for (const id of ids) {
      if (id === focus) continue
      const point = positions.get(id)
      const force = forces.get(id)
      if (point === undefined || force === undefined) continue
      const limit = 30 * cooling + 1
      point.x += Math.max(-limit, Math.min(limit, force.x - point.x * 0.004))
      point.y += Math.max(-limit, Math.min(limit, force.y - point.y * 0.004))
    }
  }
  return positions
}
