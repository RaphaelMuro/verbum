import { PageHeader } from '@/components/ui/PageHeader'
import { LinkList } from '@/components/ui/LinkList'
import { useLevel, useStreak } from '@/hooks/useProgress'
import { paths } from '@/routes/paths'
import { pluralize } from '@/utils/text'

export const MorePage = () => {
  const streak = useStreak()
  const level = useLevel()
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Você" />
      <div className="space-y-10">
        <LinkList
          title="Meu estudo"
          items={[
            { label: 'Progresso', hint: streak === undefined || level === undefined ? undefined : `${level.level.title} · ${pluralize(streak.current, 'dia seguido', 'dias seguidos')}`, to: paths.progress },
            { label: 'Livros que já li', to: paths.readBooks },
            { label: 'Favoritos', to: paths.favorites },
            { label: 'Conquistas', to: paths.achievements },
          ]}
        />
        <LinkList
          title="Escrever"
          items={[
            { label: 'Anotações', to: paths.notes },
            { label: 'Diário', to: paths.journal },
            { label: 'Preparar aulas', to: paths.lessons },
          ]}
        />
        <LinkList
          title="Aplicativo"
          items={[
            { label: 'Configurações', to: paths.settings },
            { label: 'Meus cartões', to: paths.cards },
            { label: 'Backup e dados', to: paths.backup },
            { label: 'Sobre o Verbum', to: paths.about },
          ]}
        />
      </div>
    </div>
  )
}
