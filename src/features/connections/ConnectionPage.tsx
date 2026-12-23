import { useParams } from 'react-router'
import { GitCompareArrows, Info } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { EntityActions } from '@/components/explore/EntityActions'
import { RefLink } from '@/components/explore/RefLink'
import { PassageText } from '@/components/bible/PassageText'
import { useCatalog } from '@/hooks/useCatalog'
import { connectionKindLabels } from '@/data/flashcards/worldCards'
import { emptyFilter } from '@/services/content/cardFilter'
import { explicitnessLabels } from '@/features/connections/ConnectionsPage'
import { paths } from '@/routes/paths'

export const ConnectionPage = () => {
  const { connectionId = '' } = useParams()
  const catalog = useCatalog()
  const connection = catalog.connections.find((item) => item.id === connectionId)
  if (connection === undefined) return <EmptyState icon={GitCompareArrows} title="Conexão não encontrada" action={<ButtonLink to={paths.connections}>Ver conexões</ButtonLink>} />
  const cardIds = catalog.cards.filter((card) => card.category === 'connections' && (card.ref === connection.newRef || card.ref === connection.oldRef)).map((card) => card.id)
  const index = catalog.connections.indexOf(connection)
  const previous = catalog.connections[index - 1]
  const next = catalog.connections[index + 1]
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={connectionKindLabels[connection.kind]}
        title={connection.title}
        back={{ to: paths.connections, label: 'Conexões' }}
        actions={
          <EntityActions
            favorite={{ type: 'connection', id: connection.id, label: connection.title }}
            session={{ filter: { ...emptyFilter(), cardIds }, kind: 'random', order: 'random', size: cardIds.length, reverse: false, title: connection.title }}
            cardCount={cardIds.length}
            note={{ type: 'verse', id: connection.newRef, label: connection.title }}
            lesson={{ type: 'passage', id: connection.oldRef }}
          />
        }
      />
      <Card tone={connection.explicitness === 'stated' ? 'muted' : 'accent'}>
        <div className="flex gap-3">
          <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          <div>
            <p className="font-semibold">{explicitnessLabels[connection.explicitness]}</p>
            <p className="mt-1 text-[0.95rem]">{connection.note}</p>
            {connection.explicitness === 'interpretive' && <p className="mt-2 text-sm text-muted">Esta leitura é proposta por intérpretes cristãos e não é declarada diretamente no texto. Tradições diferentes podem avaliá-la de modos distintos.</p>}
          </div>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="text-sm font-semibold text-muted">Antigo Testamento</p>
          <RefLink refString={connection.oldRef} className="mt-1 inline-block text-lg font-semibold" />
          <div className="mt-3">
            <PassageText refString={connection.oldRef} maxVerses={12} />
          </div>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-muted">Novo Testamento</p>
          <RefLink refString={connection.newRef} className="mt-1 inline-block text-lg font-semibold" />
          <div className="mt-3">
            <PassageText refString={connection.newRef} maxVerses={12} />
          </div>
        </Card>
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        {previous !== undefined ? (
          <ButtonLink to={paths.connection(previous.id)} variant="secondary">
            ← {previous.title}
          </ButtonLink>
        ) : (
          <span />
        )}
        {next !== undefined && (
          <ButtonLink to={paths.connection(next.id)} variant="secondary">
            {next.title} →
          </ButtonLink>
        )}
      </div>
    </div>
  )
}
