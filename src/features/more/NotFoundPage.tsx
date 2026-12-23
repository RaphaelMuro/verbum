import { Compass } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { paths } from '@/routes/paths'

export const NotFoundPage = () => (
  <EmptyState
    icon={Compass}
    title="Página não encontrada"
    description="O endereço pode ter mudado. Volte ao início ou explore os conteúdos."
    action={
      <div className="flex flex-wrap justify-center gap-2">
        <ButtonLink to={paths.home}>Ir para o início</ButtonLink>
        <ButtonLink to={paths.explore} variant="secondary">
          Explorar
        </ButtonLink>
      </div>
    }
  />
)
