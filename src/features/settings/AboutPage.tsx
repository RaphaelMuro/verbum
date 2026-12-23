import { ExternalLink, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Logo } from '@/components/ui/Logo'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useCatalog } from '@/hooks/useCatalog'
import { translations } from '@/services/bible/translations'
import { formatNumber } from '@/utils/text'
import type { SourceKind } from '@/types/content'

const sourceDescriptions: Record<SourceKind, string> = {
  biblical: 'Declarado explicitamente no texto bíblico, com referência.',
  historical: 'Dado histórico ou geográfico externo ao texto, apresentado como tal.',
  tradition: 'Atribuição ou costume transmitido por tradições judaicas ou cristãs.',
  interpretation: 'Leitura teológica do texto. Tradições diferentes podem divergir.',
  academic: 'Proposta de estudiosos, sem consenso definitivo.',
}

const libraries = ['React', 'React Router', 'Vite', 'TypeScript', 'Tailwind CSS', 'Dexie.js', 'Motion', 'Recharts', 'Lucide', 'Workbox', 'Lora e Inter (Fontsource)']

export const AboutPage = () => {
  const catalog = useCatalog()
  return (
    <div className="space-y-6">
      <PageHeader title="Sobre o Verbum" back={{ to: '/mais', label: 'Mais' }} />
      <Card className="space-y-3">
        <Logo />
        <p className="font-serif text-lg">Conheça as Escrituras, um cartão de cada vez.</p>
        <p className="text-sm text-muted">
          Verbum vem do latim e significa “palavra”. É uma plataforma de memorização e estudo bíblico que funciona sem conta, sem servidor e sem internet depois de instalada. Todo o progresso fica no seu dispositivo.
        </p>
        <dl className="grid grid-cols-2 gap-3 pt-2 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Cartões</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(catalog.cards.length)}</dd>
          </div>
          <div>
            <dt className="text-muted">Personagens</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(catalog.characters.length)}</dd>
          </div>
          <div>
            <dt className="text-muted">Acontecimentos</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(catalog.events.length)}</dd>
          </div>
          <div>
            <dt className="text-muted">Lugares</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(catalog.places.length)}</dd>
          </div>
        </dl>
      </Card>
      <Card>
        <SectionTitle title="Confiabilidade do conteúdo" />
        <div className="mb-4 flex gap-3 text-sm">
          <ShieldCheck className="size-5 shrink-0 text-success" aria-hidden />
          <p>Cada informação traz uma referência bíblica verificável. Quando as Escrituras não informam algo, o Verbum diz “Não informado nas Escrituras” em vez de preencher a lacuna. Datas são indicadas como estimativas e divergências cronológicas são apontadas.</p>
        </div>
        <ul className="space-y-2">
          {(Object.keys(sourceLabels) as SourceKind[]).map((kind) => (
            <li key={kind} className="flex flex-wrap items-baseline gap-2 text-sm">
              <Badge tone={kind === 'biblical' ? 'success' : 'warning'}>{sourceLabels[kind]}</Badge>
              <span className="text-muted">{sourceDescriptions[kind]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">Encontrou um erro? Use “Relatar erro” no cartão. O relato fica salvo no dispositivo e segue no backup.</p>
      </Card>
      <Card>
        <SectionTitle title="Traduções bíblicas" description="Somente textos em domínio público ou com licença livre." />
        <ul className="space-y-3">
          {translations.map((translation) => (
            <li key={translation.id} className="text-sm">
              <a href={translation.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
                {translation.name}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
              <p className="text-muted">
                {translation.license}. {translation.attribution}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <SectionTitle title="Tecnologia" />
        <p className="text-sm text-muted">Construído com software livre: {libraries.join(', ')}.</p>
        <p className="mt-2 text-xs text-muted">Versão {import.meta.env.VITE_APP_VERSION}</p>
      </Card>
    </div>
  )
}
