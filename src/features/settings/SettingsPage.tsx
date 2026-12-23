import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, DatabaseBackup, Download, HardDrive } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { Segmented } from '@/components/ui/Segmented'
import { SelectField, Switch, TextField } from '@/components/ui/Field'
import { ProgressBar } from '@/components/ui/Progress'
import { useToast } from '@/components/ui/Toast'
import { BookPicker } from '@/components/study/BookPicker'
import { useCatalog } from '@/hooks/useCatalog'
import { books } from '@/data/books/books'
import { difficultyLabels, difficultyOrder } from '@/services/content/cardFilter'
import { downloadTranslation } from '@/services/bible/bibleService'
import { translations, type TranslationId } from '@/services/bible/translations'
import { requestPersistentStorage } from '@/services/database/db'
import { describeStorageError } from '@/services/database/db'
import { paths } from '@/routes/paths'
import type { Settings, ThemePreference } from '@/types/progress'

const clampNumber = (value: string, min: number, max: number, fallback: number): number => {
  const parsed = Math.round(Number(value))
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback
}

const NumberSetting = ({ label, hint, value, min, max, onCommit }: { label: string; hint?: string; value: number; min: number; max: number; onCommit: (value: number) => void }) => {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  return (
    <TextField
      label={label}
      hint={hint}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        const next = clampNumber(text, min, max, value)
        setText(String(next))
        if (next !== value) onCommit(next)
      }}
    />
  )
}

const StorageInfo = () => {
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => {
    void navigator.storage?.estimate?.().then((value) => setEstimate({ usage: value.usage ?? 0, quota: value.quota ?? 0 }))
    void navigator.storage?.persisted?.().then(setPersisted)
  }, [])
  const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return (
    <div className="space-y-2 text-sm">
      {estimate !== null && estimate.quota > 0 && (
        <>
          <p>
            Em uso: {megabytes(estimate.usage)} de {megabytes(estimate.quota)} disponíveis
          </p>
          <ProgressBar value={estimate.usage / estimate.quota} label="Uso do armazenamento" size="sm" />
        </>
      )}
      <p className="text-muted">{persisted === true ? 'Armazenamento persistente ativo: o navegador evitará apagar seus dados automaticamente.' : 'Armazenamento padrão: o navegador pode limpar dados se o dispositivo ficar sem espaço.'}</p>
      {persisted === false && (
        <Button size="sm" variant="secondary" icon={HardDrive} onClick={() => void requestPersistentStorage().then(setPersisted)}>
          Pedir armazenamento persistente
        </Button>
      )}
    </div>
  )
}

const OfflineBible = () => {
  const { notify } = useToast()
  const [progress, setProgress] = useState<Partial<Record<TranslationId, number>>>({})
  const download = async (id: TranslationId) => {
    setProgress((current) => ({ ...current, [id]: 0 }))
    try {
      await downloadTranslation(
        id,
        books.map((book) => book.id),
        (done) => setProgress((current) => ({ ...current, [id]: done })),
      )
      notify({ tone: 'success', title: 'Tradução disponível offline' })
    } catch (error) {
      setProgress((current) => ({ ...current, [id]: undefined }))
      notify({ tone: 'error', title: 'Download interrompido', description: error instanceof Error ? error.message : describeStorageError(error) })
    }
  }
  return (
    <ul className="space-y-3">
      {translations.map((translation) => {
        const done = progress[translation.id]
        return (
          <li key={translation.id} className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{translation.name}</p>
              <p className="text-xs text-muted">{translation.license}</p>
              {done !== undefined && <ProgressBar value={done / books.length} label={`Download de ${translation.name}`} size="sm" className="mt-1.5" />}
            </div>
            <Button size="sm" variant="secondary" icon={Download} disabled={done !== undefined && done < books.length} onClick={() => void download(translation.id)}>
              {done === books.length ? 'Baixada' : done !== undefined ? `${done}/${books.length}` : 'Baixar'}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}

export const SettingsPage = () => {
  const { settings, updateSettings, appearance, updateAppearance } = useSettings()
  const catalog = useCatalog()
  const { notify } = useToast()

  const update = (patch: Partial<Settings>) => {
    void updateSettings(patch).catch((error: unknown) => notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) }))
  }



  return (
    <div className="space-y-6">
      <PageHeader title="Configurações" />

      <Card className="space-y-5">
        <SectionTitle title="Aparência" />
        <div>
          <p className="mb-2 text-sm font-medium">Tema</p>
          <Segmented<ThemePreference>
            label="Tema"
            value={appearance.theme}
            onChange={(theme) => updateAppearance({ theme })}
            options={[
              { value: 'system', label: 'Automático' },
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Escuro' },
            ]}
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Tamanho do texto</p>
          <Segmented
            label="Tamanho do texto"
            value={String(appearance.fontScale)}
            onChange={(value) => updateAppearance({ fontScale: Number(value) })}
            options={[
              { value: '0.9', label: 'Menor' },
              { value: '1', label: 'Padrão' },
              { value: '1.1', label: 'Maior' },
              { value: '1.2', label: 'Grande' },
            ]}
          />
        </div>
        <Switch label="Reduzir animações" description="Desativa transições e o giro dos cartões." checked={settings.reduceMotion} onChange={(reduceMotion) => update({ reduceMotion })} />
      </Card>

      <Card className="space-y-5">
        <SectionTitle title="Estudo" />
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberSetting label="Meta diária (cartões)" value={settings.dailyGoal} min={5} max={500} onCommit={(dailyGoal) => update({ dailyGoal })} />
          <NumberSetting label="Cartões por sessão" value={settings.sessionSize} min={5} max={200} onCommit={(sessionSize) => update({ sessionSize })} />
          <NumberSetting label="Novos por dia" hint="Limite de cartões inéditos no estudo do dia." value={settings.newCardsPerDay} min={0} max={200} onCommit={(newCardsPerDay) => update({ newCardsPerDay })} />
        </div>
        <SelectField
          label="Nível de dificuldade padrão"
          value={settings.defaultDifficulty}
          onChange={(event) => update({ defaultDifficulty: difficultyOrder.find((item) => item === event.target.value) ?? 'mixed' })}
          options={[{ value: 'mixed', label: 'Misto' }, ...difficultyOrder.map((item) => ({ value: item, label: difficultyLabels[item] }))]}
        />
        <Switch label="Mostrar intervalo da próxima revisão" description="Exibe nos botões de avaliação quando o cartão voltará." checked={settings.showIntervals} onChange={(showIntervals) => update({ showIntervals })} />
        <Switch label="Gestos de deslizar" description="Depois de revelar, deslize para a direita para Acertei e para a esquerda para Errei. Os botões continuam disponíveis." checked={settings.enableSwipe} onChange={(enableSwipe) => update({ enableSwipe })} />
      </Card>

      <Card className="space-y-5">
        <SectionTitle title="Personalização" />
        <NameSetting value={settings.displayName} onCommit={(displayName) => update({ displayName })} />
        <div>
          <p className="mb-2 text-sm font-medium">Livros favoritos</p>
          <BookPicker value={settings.favoriteBooks} onChange={(favoriteBooks) => update({ favoriteBooks })} />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Temas favoritos</p>
          <div className="flex flex-wrap gap-1.5">
            {catalog.themes.map((theme) => (
              <Chip
                key={theme.id}
                selected={settings.favoriteThemes.includes(theme.id)}
                onClick={() => update({ favoriteThemes: settings.favoriteThemes.includes(theme.id) ? settings.favoriteThemes.filter((id) => id !== theme.id) : [...settings.favoriteThemes, theme.id] })}
              >
                {theme.name}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Bíblia offline" description="Os textos são baixados sob demanda. Baixe uma tradução inteira para ler sem internet." />
        <OfflineBible />
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Armazenamento" />
        <StorageInfo />
        <Link to={paths.backup} className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-4 hover:bg-surface-2">
          <DatabaseBackup className="size-5 text-accent" aria-hidden />
          <span className="flex-1 font-medium">Backup, importação e exclusão de dados</span>
          <ChevronRight className="size-4 text-muted" aria-hidden />
        </Link>
      </Card>
    </div>
  )
}

const NameSetting = ({ value, onCommit }: { value: string; onCommit: (value: string) => void }) => {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <TextField
      label="Como devemos chamar você?"
      hint="Usado apenas na saudação da tela inicial."
      value={text}
      maxLength={40}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        if (text.trim() !== value) onCommit(text.trim())
      }}
    />
  )
}
