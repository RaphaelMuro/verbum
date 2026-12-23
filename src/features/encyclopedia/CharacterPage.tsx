import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { UserRound } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { EntityActions } from '@/components/explore/EntityActions'
import { InfoList } from '@/components/explore/InfoList'
import { RefLink } from '@/components/explore/RefLink'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { roleLabels } from '@/features/encyclopedia/roles'
import { shortName } from '@/utils/text'
import { kingdomLabels, reigns } from '@/data/characters/kingdoms'
import { entitySession } from '@/services/session/sessionPresets'
import { paths } from '@/routes/paths'
import type { Certainty, Character, FamilyRelation, RefString } from '@/types/content'

const certaintyBadge = (certainty: Certainty) =>
  certainty === 'explicit' ? null : <Badge tone="warning">{certainty === 'inferred' ? 'Inferido' : 'Discutido'}</Badge>

interface Relative {
  character: Character
  relation: FamilyRelation
  label: string
}

const PersonLink = ({ relative }: { relative: Relative }) => (
  <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1">
    <Link to={paths.character(relative.character.id)} className="font-medium text-ink underline-offset-4 hover:underline">
      {shortName(relative.character.name)}
    </Link>
    <span className="text-xs text-muted">{relative.label}</span>
    <RefLink refString={relative.relation.ref} short className="text-xs" />
    {certaintyBadge(relative.relation.certainty)}
    {relative.relation.note !== undefined && <span className="w-full text-xs text-muted">{relative.relation.note}</span>}
  </li>
)

const RelativeList = ({ items }: { items: Relative[] }) =>
  items.length === 0 ? null : (
    <ul>
      {items.map((item) => (
        <PersonLink key={`${item.character.id}-${item.relation.type}-${item.relation.ref}`} relative={item} />
      ))}
    </ul>
  )

export const CharacterPage = () => {
  const { characterId = '' } = useParams()
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const character = catalog.characterById.get(characterId)
  const family = useMemo(() => {
    if (character === undefined) return null
    const resolve = (relation: FamilyRelation, otherId: string, label: string): Relative[] => {
      const other = catalog.characterById.get(otherId)
      return other === undefined ? [] : [{ character: other, relation, label }]
    }
    const relations = catalog.relations
    return {
      parents: relations.filter((relation) => relation.to === character.id && (relation.type === 'parent' || relation.type === 'adoptive-parent')).flatMap((relation) => resolve(relation, relation.from, relation.type === 'adoptive-parent' ? 'adotivo ou de criação' : '')),
      children: relations.filter((relation) => relation.from === character.id && (relation.type === 'parent' || relation.type === 'adoptive-parent')).flatMap((relation) => resolve(relation, relation.to, relation.type === 'adoptive-parent' ? 'adotivo ou de criação' : '')),
      spouses: relations.filter((relation) => relation.type === 'spouse' && (relation.from === character.id || relation.to === character.id)).flatMap((relation) => resolve(relation, relation.from === character.id ? relation.to : relation.from, '')),
      siblings: relations.filter((relation) => relation.type === 'sibling' && (relation.from === character.id || relation.to === character.id)).flatMap((relation) => resolve(relation, relation.from === character.id ? relation.to : relation.from, '')),
      others: relations
        .filter((relation) => ['ancestor', 'in-law', 'kin'].includes(relation.type) && (relation.from === character.id || relation.to === character.id))
        .flatMap((relation) => resolve(relation, relation.from === character.id ? relation.to : relation.from, relation.type === 'ancestor' ? (relation.from === character.id ? 'descendente' : 'antepassado') : relation.type === 'in-law' ? 'parente por casamento' : 'parente')),
    }
  }, [catalog, character])
  const links = useMemo(() => (character === undefined ? [] : catalog.links.filter((link) => link.from === character.id || link.to === character.id)), [catalog.links, character])
  const cardCount = useMemo(() => cards.filter((card) => card.entity?.type === 'character' && card.entity.id === characterId).length, [cards, characterId])
  const events = useMemo(() => (character === undefined ? [] : catalog.events.filter((event) => event.characters.includes(character.id))), [catalog.events, character])

  if (character === undefined || family === null) return <EmptyState icon={UserRound} title="Personagem não encontrado" />
  const name = shortName(character.name)
  const period = catalog.periods.find((item) => item.id === character.period)
  const reign = reigns[character.id]
  const refs: Array<{ label: string; ref: RefString }> = [
    { label: 'Apresentação', ref: character.introducedIn },
    ...(character.events ?? []).filter((event) => event.ref !== undefined).map((event) => ({ label: event.text, ref: event.ref as RefString })),
    ...(character.occupations ?? []).map((occupation) => ({ label: occupation.label, ref: occupation.ref })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={character.testament.map((item) => (item === 'old' ? 'Antigo Testamento' : 'Novo Testamento')).join(' · ')}
        title={character.name}
        description={character.summary}
        back={{ to: paths.characters, label: 'Personagens' }}
        actions={
          <EntityActions
            favorite={{ type: 'character', id: character.id, label: character.name }}
            session={entitySession('character', character.id, name)}
            cardCount={cardCount}
            note={{ type: 'character', id: character.id, label: name }}
            lesson={{ type: 'character', id: character.id }}
            graphId={`character:${character.id}`}
          />
        }
      />
      <div className="flex flex-wrap gap-1.5">
        {character.roles.map((role) => (
          <Badge key={role} tone="accent">
            {roleLabels[role]}
          </Badge>
        ))}
        {reign !== undefined && <Badge tone="info">{kingdomLabels[reign.kingdom]}</Badge>}
        {character.fame === 'lesser-known' && <Badge>Personagem pouco conhecido</Badge>}
        {character.unnamed === true && <Badge tone="warning">Nome não registrado no texto</Badge>}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="Ficha" as="h2" />
          <InfoList
            items={[
              { label: 'Nome', value: character.name },
              {
                label: 'Outros nomes',
                value:
                  (character.alternateNames ?? []).length === 0
                    ? null
                    : (character.alternateNames ?? []).map((alias) => (
                        <span key={alias.text} className="mr-3 inline-flex items-center gap-1.5">
                          {alias.text}
                          {alias.ref !== undefined && <RefLink refString={alias.ref} short className="text-xs" />}
                        </span>
                      )),
              },
              {
                label: 'Significado do nome',
                value:
                  character.nameMeaning === undefined ? null : (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {character.nameMeaning.text}
                      {character.nameMeaning.ref !== undefined && <RefLink refString={character.nameMeaning.ref} short className="text-xs" />}
                      {character.nameMeaning.kind !== undefined && character.nameMeaning.kind !== 'biblical' && <Badge tone="warning">{sourceLabels[character.nameMeaning.kind]}</Badge>}
                    </span>
                  ),
              },
              { label: 'Período', value: period === undefined ? null : `${period.name} (${period.dating})` },
              { label: 'Origem', value: character.origin === undefined ? null : <span>{character.origin.text} {character.origin.ref !== undefined && <RefLink refString={character.origin.ref} short className="text-xs" />}</span> },
              { label: 'Tribo', value: character.tribe },
              {
                label: 'Profissão e cargo',
                value:
                  (character.occupations ?? []).length === 0
                    ? null
                    : (
                        <ul className="space-y-1">
                          {(character.occupations ?? []).map((occupation) => (
                            <li key={occupation.label}>
                              {occupation.label} <RefLink refString={occupation.ref} short className="text-xs" />
                            </li>
                          ))}
                        </ul>
                      ),
              },
              { label: 'Características', value: (character.traits ?? []).length === 0 ? null : (character.traits ?? []).join(', ') },
              { label: 'Apresentado em', value: <RefLink refString={character.firstMention ?? character.introducedIn} /> },
              { label: 'Última menção', value: character.lastMention === undefined ? null : <RefLink refString={character.lastMention} /> },
              {
                label: 'Livros em que aparece',
                value: (
                  <span className="flex flex-wrap gap-1.5">
                    {character.books.map((book) => (
                      <Link key={book} to={paths.book(book)} className="rounded-lg bg-surface-2 px-2 py-0.5 text-sm hover:bg-surface-3">
                        {catalog.bookById.get(book)?.name ?? book}
                      </Link>
                    ))}
                  </span>
                ),
              },
            ]}
          />
        </Card>
        <Card>
          <SectionTitle title="Família" as="h2" />
          <div className="space-y-4 text-[0.95rem]">
            {[
              ['Pais', family.parents],
              ['Cônjuge', family.spouses],
              ['Filhos', family.children],
              ['Irmãos', family.siblings],
              ['Outros parentes', family.others],
            ].map(([label, items]) => (
              <div key={label as string}>
                <p className="text-sm font-medium text-muted">{label as string}</p>
                {(items as Relative[]).length === 0 ? <p className="text-sm text-muted italic">Não informado nas Escrituras ou não cadastrado</p> : <RelativeList items={items as Relative[]} />}
              </div>
            ))}
          </div>
        </Card>
      </div>
      {(character.events ?? []).length > 0 && (
        <Card>
          <SectionTitle title="Principais acontecimentos" as="h2" />
          <ol className="space-y-3">
            {(character.events ?? []).map((event, index) => (
              <li key={event.text} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-serif text-sm font-semibold text-accent">{index + 1}</span>
                <span className="flex-1">
                  {event.text}
                  {event.ref !== undefined && (
                    <>
                      {' '}
                      <RefLink refString={event.ref} short className="text-sm" />
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
          {events.length > 0 && (
            <p className="mt-4 text-sm text-muted">
              Na linha do tempo:{' '}
              {events.map((event, index) => (
                <span key={event.id}>
                  {index > 0 && ', '}
                  <Link to={paths.event(event.id)} className="text-accent hover:underline">
                    {event.title}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </Card>
      )}
      {(character.curiosities ?? []).length > 0 && (
        <Card tone="accent">
          <SectionTitle title="Curiosidades" as="h2" />
          <ul className="space-y-2.5">
            {(character.curiosities ?? []).map((curiosity) => (
              <li key={curiosity.text} className="text-[0.95rem]">
                {curiosity.text} {curiosity.ref !== undefined && <RefLink refString={curiosity.ref} short className="text-sm" />}
                {curiosity.kind !== undefined && curiosity.kind !== 'biblical' && (
                  <Badge tone="warning" className="ml-2">
                    {sourceLabels[curiosity.kind]}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {links.length > 0 && (
        <Card>
          <SectionTitle title="Personagens relacionados" as="h2" action={<Link to={paths.graphFocus(`character:${character.id}`)} className="text-sm text-accent hover:underline">Ver no mapa</Link>} />
          <ul className="grid gap-2 sm:grid-cols-2">
            {links.map((link) => {
              const otherId = link.from === character.id ? link.to : link.from
              const other = catalog.characterById.get(otherId)
              if (other === undefined) return null
              const sentence = link.from === character.id ? `${name} → ${link.label.toLowerCase()} ${shortName(other.name)}` : `${shortName(other.name)} → ${link.label.toLowerCase()} ${name}`
              return (
                <li key={`${link.from}-${link.to}-${link.kind}`} className="rounded-xl bg-surface-2 px-3 py-2.5">
                  <Link to={paths.character(other.id)} className="font-medium hover:underline">
                    {shortName(other.name)}
                  </Link>
                  <p className="text-sm text-muted">
                    {sentence} · <RefLink refString={link.ref} short />
                  </p>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
      <Card tone="muted">
        <SectionTitle title="Referências bíblicas" as="h2" />
        <ul className="flex flex-wrap gap-2">
          {refs.map((item) => (
            <li key={`${item.label}-${item.ref}`} title={item.label}>
              <RefLink refString={item.ref} className="inline-flex min-h-9 items-center rounded-lg bg-surface px-2.5 text-sm no-underline" />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
