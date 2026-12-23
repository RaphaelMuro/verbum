import { Search } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { LinkList, type LinkListItem } from '@/components/ui/LinkList'
import { useCatalog } from '@/hooks/useCatalog'
import { deepDives, exploreCategories } from '@/features/explore/exploreCategories'
import { paths } from '@/routes/paths'

const groups = [
  { title: 'Bíblia', ids: ['books', 'verses', 'themes', 'curiosities'] },
  { title: 'Pessoas', ids: ['characters', 'kings', 'prophets', 'apostles', 'genealogies', 'professions'] },
  { title: 'História', ids: ['events', 'places'] },
]

export const ExplorePage = () => {
  const catalog = useCatalog()
  const rows = (ids: string[]): LinkListItem[] =>
    ids.flatMap((id) => exploreCategories.filter((category) => category.id === id).map((category) => ({ label: category.title, to: category.to, value: category.count(catalog) })))
  const extras: Record<string, LinkListItem[]> = {
    Bíblia: [{ label: 'Ler a Bíblia', to: '/leitor' }],
    História: deepDives.map((item) => ({ label: item.title, to: item.to })),
  }
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Explorar" />
      <button type="button" onClick={() => window.dispatchEvent(new Event('verbum:open-search'))} className="mb-8 flex min-h-14 w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 text-left text-muted">
        <Search size={20} aria-hidden />
        Buscar pessoa, lugar ou pergunta
      </button>
      <div className="space-y-10">
        {groups.map((group) => (
          <LinkList key={group.title} title={group.title} items={[...(group.title === 'Bíblia' ? (extras.Bíblia ?? []) : []), ...rows(group.ids), ...(group.title === 'História' ? (extras.História ?? []) : [])]} />
        ))}
        <LinkList title="Traduções" items={[{ label: 'Comparar traduções', to: paths.compare }]} />
      </div>
    </div>
  )
}
