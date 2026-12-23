import { Link } from 'react-router'
import { GitBranch, ListOrdered } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { SectionTitle } from '@/components/ui/Card'
import { useCatalog } from '@/hooks/useCatalog'
import { genealogyTrees, lineages } from '@/data/genealogies/genealogies'
import { buildTree, countDescendants } from '@/services/content/genealogyTree'
import { formatRef } from '@/utils/references'
import { paths } from '@/routes/paths'
import { PracticePanel } from '@/components/practice/PracticePanel'

export const GenealogiesPage = () => {
  const catalog = useCatalog()
  return (
    <div>
      <PageHeader
        title="Famílias e linhagens"
        back={{ to: paths.explore, label: 'Explorar' }}
      />
      <PracticePanel title="Genealogias" filter={{ categories: ['genealogies'] }} quizKinds={['kinship', 'multiple-choice', 'true-false']} description="Pais, filhos, casamentos e linhagens, com perguntas variadas." />
      <SectionTitle title="Árvores navegáveis" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {genealogyTrees.map((tree) => (
          <Link key={tree.id} to={paths.genealogy(tree.id)} className="flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-soft)] hover:border-line-strong">
            <GitBranch size={20} className="text-accent" aria-hidden />
            <span className="mt-2 font-serif text-lg font-semibold">{tree.title}</span>
            <span className="mt-1 text-sm text-muted">{tree.description}</span>
            <span className="mt-auto pt-3 text-xs text-muted">{countDescendants(buildTree(catalog, tree.rootId, tree.depth))} pessoas · {formatRef(tree.ref)}</span>
          </Link>
        ))}
      </div>
      <div className="mt-8">
        <SectionTitle title="Linhagens do texto" description="Listas na ordem em que aparecem nas Escrituras." />
        <div className="grid gap-3 md:grid-cols-2">
          {lineages.map((lineage) => (
            <Link key={lineage.id} to={paths.genealogy(lineage.id)} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
              <ListOrdered size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <span>
                <span className="block font-semibold">{lineage.title}</span>
                <span className="block text-sm text-muted">{lineage.description}</span>
                <span className="mt-1 block font-serif text-sm text-accent">{formatRef(lineage.ref)}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
