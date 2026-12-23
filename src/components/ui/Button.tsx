import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Link, type LinkProps } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import { cx } from '@/utils/cx'
import { Spinner } from '@/components/ui/Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle' | 'accent' | 'inverse'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-strong shadow-[var(--shadow-soft)]',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  danger: 'bg-danger text-white hover:opacity-90',
  subtle: 'bg-surface-2 text-ink hover:bg-surface-3',
  accent: 'bg-accent-soft text-ink border border-accent/40 hover:border-accent',
  inverse: 'bg-on-primary text-primary hover:opacity-90',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-sm gap-1.5 rounded-xl',
  md: 'min-h-11 px-4 text-[0.95rem] gap-2 rounded-xl',
  lg: 'min-h-13 px-6 text-base gap-2.5 rounded-2xl',
}

export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', fullWidth = false, extra?: string): string =>
  cx(
    'inline-flex items-center justify-center font-medium transition-colors duration-150 select-none disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    extra,
  )

interface ContentProps {
  icon?: LucideIcon
  iconRight?: LucideIcon
  loading?: boolean
  children?: ReactNode
  size?: ButtonSize
}

const iconSize = (size: ButtonSize = 'md'): number => (size === 'sm' ? 16 : size === 'lg' ? 20 : 18)

const ButtonContent = ({ icon: Icon, iconRight: IconRight, loading, children, size }: ContentProps) => (
  <>
    {loading === true ? <Spinner size={iconSize(size)} /> : Icon !== undefined ? <Icon size={iconSize(size)} aria-hidden strokeWidth={2} /> : null}
    {children}
    {IconRight !== undefined ? <IconRight size={iconSize(size)} aria-hidden strokeWidth={2} /> : null}
  </>
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ContentProps {
  variant?: ButtonVariant
  fullWidth?: boolean
  ref?: Ref<HTMLButtonElement>
}

export const Button = ({ variant = 'primary', size = 'md', fullWidth = false, icon, iconRight, loading, className, children, type = 'button', disabled, ...rest }: ButtonProps) => (
  <button type={type} className={buttonClass(variant, size, fullWidth, className)} disabled={disabled === true || loading === true} aria-busy={loading === true || undefined} {...rest}>
    <ButtonContent icon={icon} iconRight={iconRight} loading={loading} size={size}>
      {children}
    </ButtonContent>
  </button>
)

export interface ButtonLinkProps extends LinkProps, Omit<ContentProps, 'loading'> {
  variant?: ButtonVariant
  fullWidth?: boolean
}

export const ButtonLink = ({ variant = 'primary', size = 'md', fullWidth = false, icon, iconRight, className, children, ...rest }: ButtonLinkProps) => (
  <Link className={buttonClass(variant, size, fullWidth, className)} {...rest}>
    <ButtonContent icon={icon} iconRight={iconRight} size={size}>
      {children}
    </ButtonContent>
  </Link>
)

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  label: string
  variant?: ButtonVariant
  size?: ButtonSize
  active?: boolean
}

export const IconButton = ({ icon: Icon, label, variant = 'ghost', size = 'md', active = false, className, type = 'button', ...rest }: IconButtonProps) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={cx(
      'inline-flex shrink-0 items-center justify-center rounded-xl transition-colors duration-150 disabled:opacity-40',
      size === 'sm' ? 'size-9' : size === 'lg' ? 'size-12' : 'size-11',
      variants[variant],
      active && 'text-accent',
      className,
    )}
    {...rest}
  >
    <Icon size={iconSize(size)} aria-hidden strokeWidth={2} />
  </button>
)
