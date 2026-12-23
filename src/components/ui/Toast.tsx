import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, CircleCheck, Info, Trophy, X } from 'lucide-react'
import { cx } from '@/utils/cx'

export type ToastTone = 'success' | 'error' | 'info' | 'achievement'

interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  description?: string
}

interface ToastApi {
  notify: (toast: Omit<ToastItem, 'id'>) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const icons = { success: CircleCheck, error: CircleAlert, info: Info, achievement: Trophy }
const tones = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-info',
  achievement: 'text-accent',
}

let nextId = 1

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<ToastItem[]>([])
  const dismiss = useCallback((id: number) => setItems((current) => current.filter((item) => item.id !== id)), [])
  const notify = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = nextId
      nextId += 1
      setItems((current) => [...current.slice(-3), { ...toast, id }])
      window.setTimeout(() => dismiss(id), toast.tone === 'error' ? 7000 : 4500)
    },
    [dismiss],
  )
  const value = useMemo(() => ({ notify }), [notify])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]" aria-live="polite" role="status">
        <AnimatePresence>
          {items.map((item) => {
            const Icon = icons[item.tone]
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: -16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-[var(--shadow-lift)]"
              >
                <Icon size={20} className={cx('mt-0.5 shrink-0', tones[item.tone])} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.title}</p>
                  {item.description !== undefined && <p className="mt-0.5 text-sm text-muted">{item.description}</p>}
                </div>
                <button type="button" onClick={() => dismiss(item.id)} className="-m-1 rounded-lg p-1 text-muted hover:text-ink" aria-label="Dispensar aviso">
                  <X size={16} aria-hidden />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = (): ToastApi => {
  const context = useContext(ToastContext)
  if (context === null) throw new Error('ToastProvider ausente')
  return context
}
