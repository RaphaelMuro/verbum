import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useOnline } from '@/hooks/useMediaQuery'

export const UpdatePrompt = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  const online = useOnline()
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-3 lg:bottom-4">
      {!online && (
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted shadow-[var(--shadow-soft)]" role="status">
          <WifiOff size={14} aria-hidden />
          Você está offline. Seu progresso continua salvo neste dispositivo.
        </div>
      )}
      {needRefresh && (
        <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-lift)]" role="alert">
          <RefreshCw size={18} className="shrink-0 text-accent" aria-hidden />
          <p className="flex-1 text-sm">Nova versão do Verbum disponível. Seu progresso será mantido.</p>
          <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>
            Depois
          </Button>
          <Button size="sm" onClick={() => void updateServiceWorker(true)}>
            Atualizar
          </Button>
        </div>
      )}
    </div>
  )
}
