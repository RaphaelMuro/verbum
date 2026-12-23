import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { buildTree, countDescendants } from '@/services/content/genealogyTree'
import { genealogyTrees } from '@/data/genealogies/genealogies'

const catalog = buildCatalog()

describe('genealogy trees', () => {
  it('builds every registered tree with descendants', () => {
    genealogyTrees.forEach((tree) => {
      const root = buildTree(catalog, tree.rootId, tree.depth)
      expect(root.id).toBe(tree.rootId)
      expect(countDescendants(root), tree.id).toBeGreaterThan(0)
    })
  })

  it('lists the sons of Jacob', () => {
    const root = buildTree(catalog, 'jaco', 2)
    expect(root.children.map((child) => child.id)).toEqual(expect.arrayContaining(['rubem', 'levi', 'juda', 'jose', 'benjamim']))
  })
})
