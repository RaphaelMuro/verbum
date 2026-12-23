import { useRef, useState, type ChangeEvent } from 'react'
import { AlertTriangle, Download, FileJson, FileSpreadsheet, FileText, Trash2, Upload } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Segmented } from '@/components/ui/Segmented'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { useAllCards } from '@/hooks/useCatalog'
import { db, describeStorageError, type DataTableName } from '@/services/database/db'
import { backupFileName, BackupValidationError, clearAllData, createBackup, parseBackup, restoreBackup, summarizeBackup, type BackupFile, type RestoreMode } from '@/services/backup/backup'
import { cardsExport, lessonsExport, notesExport, notesMarkdown, progressCsv } from '@/services/export/exporters'
import { downloadText, readFileText } from '@/services/export/download'
import { formatDateTime } from '@/utils/date'
import { APPEARANCE_KEY } from '@/services/settings/settings'

const tableLabels: Record<DataTableName, string> = {
  reviews: 'Cartões estudados',
  reviewLogs: 'Registros de revisão',
  activity: 'Dias de atividade',
  favorites: 'Favoritos',
  notes: 'Anotações e diário',
  decks: 'Baralhos',
  customCards: 'Cartões pessoais',
  plans: 'Planos',
  achievements: 'Conquistas',
  lessons: 'Estudos',
  sessions: 'Sessões pausadas',
  topics: 'Desempenho no quiz',
  reports: 'Relatos de erro',
  kv: 'Preferências',
}

const today = () => new Date().toISOString().slice(0, 10)

export const BackupPage = () => {
  const { cardById } = useAllCards()
  const { notify } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [mode, setMode] = useState<RestoreMode>('replace')
  const [restoring, setRestoring] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [confirmText, setConfirmText] = useState('')

  const run = async (action: () => Promise<void>, success: string) => {
    try {
      await action()
      notify({ tone: 'success', title: success })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível concluir', description: describeStorageError(error) })
    }
  }

  const exportBackup = () =>
    run(async () => {
      const backup = await createBackup()
      downloadText(backupFileName(), JSON.stringify(backup))
    }, 'Backup exportado')

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    try {
      setPending(parseBackup(await readFileText(file)))
    } catch (error) {
      notify({ tone: 'error', title: 'Arquivo inválido', description: error instanceof BackupValidationError ? error.message : 'Não foi possível ler o arquivo.' })
    }
  }

  const confirmRestore = async () => {
    if (pending === null) return
    setRestoring(true)
    try {
      await restoreBackup(pending, mode)
      notify({ tone: 'success', title: 'Backup restaurado', description: 'Recarregando o aplicativo…' })
      setPending(null)
      window.setTimeout(() => window.location.reload(), 800)
    } catch (error) {
      notify({ tone: 'error', title: 'Falha na restauração', description: describeStorageError(error) })
    } finally {
      setRestoring(false)
    }
  }

  const summary = pending === null ? null : summarizeBackup(pending)

  return (
    <div className="space-y-6">
      <PageHeader title="Backup e portabilidade" back={{ to: '/configuracoes', label: 'Configurações' }} />

      <Card tone="accent" className="flex gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold">Seus dados ficam somente neste navegador</p>
          <p className="mt-1">
            O Verbum não tem conta nem servidor. Progresso, anotações, planos e estudos são gravados localmente. Limpar os dados do navegador, desinstalar o app ou usar a navegação anônima pode apagar tudo. Exporte um backup com frequência e guarde o arquivo em local seguro.
          </p>
        </div>
      </Card>

      <Card className="space-y-4">
        <SectionTitle title="Backup completo" description="Um arquivo JSON com todo o seu progresso. Use-o para restaurar ou transferir para outro dispositivo." />
        <div className="flex flex-wrap gap-2">
          <Button icon={Download} onClick={() => void exportBackup()}>
            Exportar backup
          </Button>
          <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>
            Importar backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={(event) => void onFile(event)} />
        </div>
        <p className="text-sm text-muted">Para transferir: exporte aqui, envie o arquivo para o outro aparelho e use “Importar backup” nele.</p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle title="Exportações parciais" />
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" icon={FileSpreadsheet} onClick={() => void run(async () => downloadText(`verbum-progresso-${today()}.csv`, progressCsv(await db.reviews.toArray(), cardById), 'text/csv'), 'Planilha exportada')}>
            Progresso (CSV)
          </Button>
          <Button variant="secondary" icon={FileText} onClick={() => void run(async () => downloadText(`verbum-anotacoes-${today()}.md`, notesMarkdown(await db.notes.toArray()), 'text/markdown'), 'Anotações exportadas')}>
            Anotações (Markdown)
          </Button>
          <Button variant="secondary" icon={FileJson} onClick={() => void run(async () => downloadText(`verbum-anotacoes-${today()}.json`, JSON.stringify(notesExport(await db.notes.toArray()))), 'Anotações exportadas')}>
            Anotações (JSON)
          </Button>
          <Button variant="secondary" icon={FileJson} onClick={() => void run(async () => downloadText(`verbum-cartoes-${today()}.json`, JSON.stringify(cardsExport(await db.decks.toArray(), await db.customCards.toArray()))), 'Cartões exportados')}>
            Cartões pessoais e baralhos
          </Button>
          <Button variant="secondary" icon={FileJson} onClick={() => void run(async () => downloadText(`verbum-estudos-${today()}.json`, JSON.stringify(lessonsExport(await db.lessons.toArray()))), 'Estudos exportados')}>
            Estudos e aulas (JSON)
          </Button>
        </div>
        <p className="text-sm text-muted">Para gerar o PDF formatado de um estudo, abra-o em Preparar aulas e use “Exportar PDF”.</p>
      </Card>

      <Card className="space-y-3 border-danger/40">
        <SectionTitle title="Apagar todos os dados" description="Remove progresso, ofensiva, anotações, planos, estudos e preferências deste dispositivo." />
        <Button variant="danger" icon={Trash2} onClick={() => setClearing(true)}>
          Apagar dados
        </Button>
      </Card>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Restaurar backup"
        description={summary === null || summary.exportedAt === '' ? undefined : `Criado em ${formatDateTime(Date.parse(summary.exportedAt))}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancelar
            </Button>
            <Button variant={mode === 'replace' ? 'danger' : 'primary'} loading={restoring} onClick={() => void confirmRestore()}>
              {mode === 'replace' ? 'Substituir dados' : 'Mesclar dados'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {summary !== null &&
              (Object.entries(summary.counts) as Array<[DataTableName, number]>)
                .filter(([, count]) => count > 0)
                .map(([name, count]) => (
                  <li key={name} className="flex justify-between gap-2">
                    <span className="text-muted">{tableLabels[name]}</span>
                    <span className="tabular-nums">{count}</span>
                  </li>
                ))}
          </ul>
          <Segmented
            label="Modo de restauração"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'replace', label: 'Substituir' },
              { value: 'merge', label: 'Mesclar' },
            ]}
          />
          <p className="text-sm text-muted">{mode === 'replace' ? 'Os dados atuais deste dispositivo serão apagados e trocados pelos do backup.' : 'Os dados do backup serão somados aos atuais. Registros com o mesmo identificador são atualizados pela versão do backup.'}</p>
        </div>
      </Modal>

      <Modal
        open={clearing}
        onClose={() => {
          setClearing(false)
          setConfirmText('')
        }}
        title="Apagar todos os dados?"
        description="Esta ação não pode ser desfeita. Recomendamos exportar um backup antes."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setClearing(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={confirmText.trim().toUpperCase() !== 'APAGAR'}
              onClick={() =>
                void run(async () => {
                  await clearAllData()
                  localStorage.removeItem(APPEARANCE_KEY)
                  setClearing(false)
                  window.setTimeout(() => window.location.assign(import.meta.env.BASE_URL), 600)
                }, 'Dados apagados')
              }
            >
              Apagar definitivamente
            </Button>
          </>
        }
      >
        <TextField label='Digite "APAGAR" para confirmar' value={confirmText} onChange={(event) => setConfirmText(event.target.value)} autoComplete="off" />
      </Modal>
    </div>
  )
}
