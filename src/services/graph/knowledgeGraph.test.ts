import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { buildKnowledgeGraph, buildView, layoutGraph, nodeKey, otherEnd, type GraphEdgeGroup, type GraphNodeType } from '@/services/graph/knowledgeGraph'

const catalog = buildCatalog()
const graph = buildKnowledgeGraph(catalog)
const allTypes = new Set<GraphNodeType>(['character', 'book', 'event', 'place', 'theme'])
const allGroups = new Set<GraphEdgeGroup>(['family', 'relationship', 'appears', 'event', 'location', 'theme', 'testaments'])

describe('knowledge graph', () => {
  it('every edge has a reference and valid ends', () => {
    for (const edge of graph.edges) {
      expect(edge.ref.length).toBeGreaterThan(0)
      expect(graph.nodes.has(edge.source)).toBe(true)
      expect(graph.nodes.has(edge.target)).toBe(true)
    }
  })

  it('connects David to Saul, Jonathan, Samuel, Solomon and Goliath', () => {
    const david = nodeKey('character', 'davi')
    const neighbors = new Set((graph.adjacency.get(david) ?? []).map((edge) => otherEnd(edge, david)))
    for (const id of ['saul', 'jonatas', 'samuel', 'salomao', 'golias']) expect(neighbors.has(nodeKey('character', id))).toBe(true)
  })

  it('builds a filtered view and lays it out', () => {
    const focus = nodeKey('character', 'davi')
    const view = buildView(graph, focus, { expanded: [], nodeTypes: new Set<GraphNodeType>(['character']), groups: allGroups, limitPerNode: 12 })
    expect(view.nodes.every((node) => node.type === 'character')).toBe(true)
    expect(view.nodes.length).toBeLessThanOrEqual(13)
    const positions = layoutGraph(view, focus, 40)
    expect(positions.get(focus)).toEqual({ x: 0, y: 0 })
    for (const point of positions.values()) expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true)
  })

  it('expands neighbors of an expanded node', () => {
    const focus = nodeKey('character', 'davi')
    const base = buildView(graph, focus, { expanded: [], nodeTypes: allTypes, groups: allGroups, limitPerNode: 40 })
    const expanded = buildView(graph, focus, { expanded: [nodeKey('character', 'salomao')], nodeTypes: allTypes, groups: allGroups, limitPerNode: 40 })
    expect(expanded.nodes.length).toBeGreaterThan(base.nodes.length)
  })
})
