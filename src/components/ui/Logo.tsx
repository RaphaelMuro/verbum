import { cx } from '@/utils/cx'

export const LogoMark = ({ size = 32, className, tile = true }: { size?: number; className?: string; tile?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
    {tile && <rect width="64" height="64" rx="15" fill="#213A36" />}
    <path d="M14 21.5c6.4 0 12.6 1.9 18 5.7v20.6c-5.4-3.4-11.6-5.2-18-5.2z" fill={tile ? '#C9A86A' : 'currentColor'} />
    <path d="M50 21.5c-6.4 0-12.6 1.9-18 5.7v20.6c5.4-3.4 11.6-5.2 18-5.2z" fill={tile ? '#C9A86A' : 'currentColor'} opacity="0.82" />
    <circle cx="32" cy="14.5" r="3.4" fill={tile ? '#C9A86A' : 'currentColor'} />
  </svg>
)

export const Logo = ({ className, size = 32, subtitle = false }: { className?: string; size?: number; subtitle?: boolean }) => (
  <span className={cx('inline-flex items-center gap-2.5', className)}>
    <LogoMark size={size} />
    <span className="flex flex-col leading-none">
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">Verbum</span>
      {subtitle && <span className="mt-1 text-[0.7rem] text-muted">Estudo bíblico</span>}
    </span>
  </span>
)
