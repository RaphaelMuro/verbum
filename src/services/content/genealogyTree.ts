import type { ContentCatalog } from '@/data/catalog'
import type { Certainty, FamilyRelation } from '@/types/content'

export type BondKind = 'biological' | 'adoptive' | 'uncertain'

export interface TreeNode {
  id: string
  bond: BondKind
  certainty: Certainty
  ref: string
  note?: string
  spouses: Array<{ id: string; ref: string; certainty: Certainty }>
  children: TreeNode[]
}

const bondOf = (relation: FamilyRelation): BondKind => (relation.type === 'adoptive-parent' ? 'adoptive' : relation.certainty === 'explicit' ? 'biological' : 'uncertain')

export const buildTree = (catalog: Pick<ContentCatalog, 'relations'>, rootId: string, maxDepth: number): TreeNode => {
  const visited = new Set<string>()
  const build = (id: string, relation: FamilyRelation | null, depth: number): TreeNode => {
    visited.add(id)
    const spouses = catalog.relations
      .filter((item) => item.type === 'spouse' && (item.from === id || item.to === id))
      .map((item) => ({ id: item.from === id ? item.to : item.from, ref: item.ref, certainty: item.certainty }))
    const childRelations = depth >= maxDepth ? [] : catalog.relations.filter((item) => (item.type === 'parent' || item.type === 'adoptive-parent') && item.from === id && !visited.has(item.to))
    const uniqueChildren = childRelations.filter((item, index) => childRelations.findIndex((other) => other.to === item.to) === index)
    return {
      id,
      bond: relation === null ? 'biological' : bondOf(relation),
      certainty: relation?.certainty ?? 'explicit',
      ref: relation?.ref ?? '',
      note: relation?.note,
      spouses,
      children: uniqueChildren.map((item) => build(item.to, item, depth + 1)),
    }
  }
  return build(rootId, null, 0)
}

export const countDescendants = (node: TreeNode): number => node.children.reduce((total, child) => total + 1 + countDescendants(child), 0)

export const collectMemberIds = (node: TreeNode): string[] => [node.id, ...node.spouses.map((spouse) => spouse.id), ...node.children.flatMap(collectMemberIds)]
