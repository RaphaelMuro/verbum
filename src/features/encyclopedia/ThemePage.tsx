import { useParams } from 'react-router'
import { Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { EntityActions } from '@/components/explore/EntityActions'
import { RefLink } from '@/components/explore/RefLink'
import { PassageText } from '@/components/bible/PassageText'
import { useCatalog } from '@/hooks/useCatalog'
import { emptyFilter } from '@/services/content/cardFilter'
import { paths } from '@/routes/paths'

export const ThemePage = () => {
  const { themeId = '' } = useParams()
  const catalog = useCatalog()
  const theme = catalog.themeById.get(themeId)
  if (theme === undefined) return <EmptyState icon={Sparkles} title="Tema não encontrado" />
  const verses = catalog.keyVerses.filter((verse) => verse.theme === theme.id)
  const cardIds = catalog.cards.filter((card) => card.category === 'verses' && verses.some((verse) => verse.ref === card.ref)).map((card) => card.id)
  return (
    <div className="space-y-6">
      <PageHeader
        title={theme.name}
        description={theme.description}
        back={{ to: paths.themes, label: 'Temas' }}
        actions={
          <EntityActions
            favorite={{ type: 'theme', id: theme.id, label: theme.name }}
            session={{ filter: { ...emptyFilter(), cardIds }, kind: 'random', order: 'random', size: cardIds.length, reverse: false, title: theme.name }}
            cardCount={cardIds.length}
            note={{ type: 'theme', id: theme.id, label: theme.name }}
            lesson={{ type: 'theme', id: theme.id }}
          />
        }
      />
      <div className="flex flex-wrap gap-1.5">
        {theme.keywords.map((keyword) => (
          <Badge key={keyword}>{keyword}</Badge>
        ))}
      </div>
      <section>
        <SectionTitle title="Passagens" description="Texto da Bíblia Livre. Toque na referência para ler o contexto completo." />
        <div className="grid gap-3 md:grid-cols-2">
          {theme.refs.map((ref) => (
            <Card key={ref}>
              <RefLink refString={ref} className="text-[0.95rem] font-semibold" />
              <div className="mt-2">
                <PassageText refString={ref} maxVerses={6} />
              </div>
            </Card>
          ))}
        </div>
      </section>
      {verses.length > 0 && (
        <section>
          <SectionTitle title="Versículos para memorizar" />
          <ul className="space-y-2">
            {verses.map((verse) => (
              <li key={verse.ref} className="rounded-2xl border border-line bg-surface p-4">
                <p className="font-serif leading-relaxed">“{verse.text}”</p>
                <RefLink refString={verse.ref} className="mt-1 inline-block text-sm" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
