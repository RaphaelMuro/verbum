import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronDown, ChevronRight, Heart } from 'lucide-react'
import type { ContentCatalog } from '@/data/catalog'
import { shortName } from '@/utils/text'
import type { TreeNode } from '@/services/content/genealogyTree'
import { countDescendants } from '@/services/content/genealogyTree'
import { RefLink } from '@/components/explore/RefLink'
import { Badge } from '@/components/ui/Badge'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'

const bondStyles = {
  biological: 'border-l-2 border-solid border-accent/60',
  adoptive: 'border-l-2 border-dashed border-info',
  uncertain: 'border-l-2 border-dotted border-warning',
}

const NodeRow = ({ node, catalog, depth, defaultOpen }: { node: TreeNode; catalog: ContentCatalog; depth: number; defaultOpen: number }) => {
  const [open, setOpen] = useState(depth < defaultOpen)
  const character = catalog.characterById.get(node.id)
  if (character === undefined) return null
  const descendants = countDescendants(node)
  return (
    <li role="treeitem" aria-expanded={node.children.length > 0 ? open : undefined} aria-selected={false} className={cx(node.bond !== 'biological' && cx('-ml-[calc(1rem+2px)] pl-4', bondStyles[node.bond]))}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
        {node.children.length > 0 ? (
          <button type="button" onClick={() => setOpen((value) => !value)} className="grid size-9 place-items-center rounded-lg hover:bg-surface-2" aria-label={open ? `Recolher descendentes de ${character.name}` : `Expandir descendentes de ${character.name}`}>
            {open ? <ChevronDown size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />}
          </button>
        ) : (
          <span className="size-9" aria-hidden />
        )}
        <Link to={paths.character(character.id)} className={cx('inline-flex min-h-10 items-center rounded-xl border bg-surface px-3 font-medium hover:border-accent', character.gender === 'female' ? 'border-[#d9b8c4] dark:border-[#6b4757]' : 'border-line')}>
          {shortName(character.name)}
        </Link>
        {node.bond === 'adoptive' && <Badge tone="info">Adoção ou criação</Badge>}
        {node.bond === 'uncertain' && <Badge tone="warning">{node.certainty === 'disputed' ? 'Relação discutida' : 'Relação inferida'}</Badge>}
        {node.ref !== '' && <RefLink refString={node.ref} short className="text-xs" />}
        {node.spouses.map((spouse) => {
          const person = catalog.characterById.get(spouse.id)
          return person === undefined ? null : (
            <Link key={spouse.id} to={paths.character(spouse.id)} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-xs text-muted hover:text-ink" title="Cônjuge">
              <Heart size={11} aria-label="Cônjuge" />
              {shortName(person.name)}
              {spouse.certainty !== 'explicit' && '?'}
            </Link>
          )
        })}
        {!open && descendants > 0 && <span className="text-xs text-muted">{descendants} descendentes</span>}
      </div>
      {node.note !== undefined && <p className="ml-11 text-xs text-muted">{node.note}</p>}
      {open && node.children.length > 0 && (
        <ul role="group" className={cx('ml-4 pl-4', bondStyles.biological)}>
          {node.children.map((child) => (
            <NodeRow key={child.id} node={child} catalog={catalog} depth={depth + 1} defaultOpen={defaultOpen} />
          ))}
        </ul>
      )}
    </li>
  )
}

export const FamilyTree = ({ root, catalog, defaultOpen = 2 }: { root: TreeNode; catalog: ContentCatalog; defaultOpen?: number }) => (
  <div>
    <ul role="tree" aria-label="Árvore genealógica" className="overflow-x-auto">
      <NodeRow node={root} catalog={catalog} depth={0} defaultOpen={defaultOpen} />
    </ul>
    <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-3 text-xs text-muted">
      <span className="flex items-center gap-2">
        <span className="h-4 border-l-2 border-solid border-accent/60" aria-hidden />
        Filiação declarada
      </span>
      <span className="flex items-center gap-2">
        <span className="h-4 border-l-2 border-dashed border-info" aria-hidden />
        Adoção ou criação
      </span>
      <span className="flex items-center gap-2">
        <span className="h-4 border-l-2 border-dotted border-warning" aria-hidden />
        Relação inferida ou discutida
      </span>
      <span className="flex items-center gap-1">
        <Heart size={11} aria-hidden />
        Cônjuge
      </span>
    </div>
  </div>
)
