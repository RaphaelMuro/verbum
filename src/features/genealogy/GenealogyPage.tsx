import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { GitBranch } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { FamilyTree } from '@/components/genealogy/FamilyTree'
import { RefLink } from '@/components/explore/RefLink'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useCatalog } from '@/hooks/useCatalog'
import { genealogyTrees, lineages } from '@/data/genealogies/genealogies'
import { buildTree, collectMemberIds } from '@/services/content/genealogyTree'
import { PracticePanel } from '@/components/practice/PracticePanel'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'

export const GenealogyPage = () => {
  const { genealogyId = '' } = useParams()
  const catalog = useCatalog()
  const tree = genealogyTrees.find((item) => item.id === genealogyId)
  const lineage = lineages.find((item) => item.id === genealogyId)
  const root = useMemo(() => (tree === undefined ? null : buildTree(catalog, tree.rootId, tree.depth)), [catalog, tree])
  const treeCardIds = useMemo(() => {
    if (root === null) return []
    const members = new Set(collectMemberIds(root))
    return catalog.cards.filter((card) => card.category === 'genealogies' && card.entity?.type === 'character' && members.has(card.entity.id)).map((card) => card.id)
  }, [catalog.cards, root])
  if (tree !== undefined && root !== null)
    return (
      <div>
        <PageHeader title={tree.title} description={tree.description} back={{ to: paths.genealogies, label: 'Genealogias' }} actions={<RefLink refString={tree.ref} />} />
        <PracticePanel title={tree.title} filter={{ cardIds: treeCardIds.length > 0 ? treeCardIds : ['sem-cartoes'] }} quizKinds={['multiple-choice', 'true-false']} description="Perguntas sobre as pessoas desta árvore." />
        <Card>
          <FamilyTree root={root} catalog={catalog} />
        </Card>
      </div>
    )
  if (lineage !== undefined)
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title={lineage.title} description={lineage.description} back={{ to: paths.genealogies, label: 'Genealogias' }} actions={<RefLink refString={lineage.ref} />} />
        <PracticePanel title={lineage.title} filter={{ tags: [`linhagem:${lineage.id}`] }} quizKinds={['multiple-choice', 'true-false']} description="Quem vem antes, quem vem depois e as mulheres citadas nesta linhagem." />
        <ol className="relative space-y-2 border-l-2 border-accent/40 pl-5">
          {lineage.entries.map((entry, index) => (
            <li key={`${entry.name}-${index}`} className="relative">
              <span className={cx('absolute top-4 -left-[1.72rem] size-3 rounded-full border-2 border-bg', entry.female === true ? 'bg-[#c48a9f]' : 'bg-accent')} aria-hidden />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                <span className="text-xs text-muted tabular-nums">{index + 1}</span>
                {entry.characterId !== undefined ? (
                  <Link to={paths.character(entry.characterId)} className="font-medium hover:underline">
                    {entry.name}
                  </Link>
                ) : (
                  <span className="font-medium">{entry.name}</span>
                )}
                {entry.female === true && <Badge tone="accent">Mulher citada</Badge>}
                <RefLink refString={entry.ref} short className="ml-auto text-xs" />
                {entry.note !== undefined && <span className="w-full text-xs text-muted">{entry.note}</span>}
              </div>
            </li>
          ))}
        </ol>
        <Card tone="muted" className="mt-6 space-y-3">
          {lineage.notes.map((note) => (
            <p key={note.text} className="text-sm">
              <Badge tone={note.kind === 'biblical' ? 'success' : 'warning'} className="mr-2">
                {sourceLabels[note.kind]}
              </Badge>
              {note.text} {note.ref !== undefined && <RefLink refString={note.ref} short />}
            </p>
          ))}
        </Card>
      </div>
    )
  return <EmptyState icon={GitBranch} title="Genealogia não encontrada" />
}
