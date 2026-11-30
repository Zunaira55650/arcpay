import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'lg' | 'sm'

const VARIANTS: Record<Variant, string> = {
  primary: 'neu-btn neu-primary text-white',
  secondary: 'neu-btn neu-raised-sm text-ink hover:text-white disabled:text-subtle disabled:shadow-none disabled:opacity-70',
  ghost: 'text-muted hover:bg-white/[0.04] hover:text-ink disabled:opacity-45',
  danger: 'neu-btn neu-raised-sm text-bad disabled:shadow-none disabled:opacity-60',
}

const SIZES: Record<Size, string> = {
  sm: 'min-h-[40px] px-3.5 text-sm',
  md: 'min-h-[44px] px-5 text-sm',
  lg: 'min-h-[54px] px-6 text-base',
}

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md', extra?: string): string =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold select-none',
    'disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    extra,
  )

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
})

/** Raised surface. Fades and rises into place; `delay` (seconds) staggers sibling cards. */
export function Card({ className, children, delay = 0 }: { className?: string; children: ReactNode; delay?: number }) {
  return (
    <section
      className={cn('neu-raised animate-rise rounded-[28px]', className)}
      style={delay > 0 ? { animationDelay: `${delay}s` } : undefined}
    >
      {children}
    </section>
  )
}

/** Shimmering placeholder for values that are still loading. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('skeleton inline-block h-4 w-20 align-middle', className)} />
}

/** Inset container for grouped read-only rows. */
export const wellClass = 'neu-inset rounded-2xl'

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan">{children}</p>
}

type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad'
const TONES: Record<Tone, string> = {
  neutral: 'text-muted',
  accent: 'text-accent-hi',
  ok: 'text-ok',
  warn: 'text-warn',
  bad: 'text-bad',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'neu-inset-sm inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold',
        TONES[tone],
      )}
    >
      {children}
    </span>
  )
}

export function Notice({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={cn('neu-inset animate-rise flex gap-3 rounded-2xl p-4 text-sm leading-relaxed', TONES[tone])}
    >
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0 text-pretty">{children}</div>
    </div>
  )
}

interface FieldProps {
  id: string
  label: string
  hint?: string
  error?: string
  optional?: boolean
  children: ReactNode
}

export function Field({ id, label, hint, error, optional, children }: FieldProps) {
  return (
    <div className="group">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink transition-colors duration-200 group-focus-within:text-accent-hi">
          {label}
        </label>
        {optional ? <span className="text-xs text-subtle">Optional</span> : null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="animate-tick mt-2.5 text-sm text-bad">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2.5 text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const inputBase = 'neu-field w-full rounded-2xl px-4 text-ink placeholder:text-subtle'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { invalid = false, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(inputBase, 'min-h-[52px] py-3 text-[15px]', className)}
      {...rest}
    />
  )
})

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export function TextArea({ invalid = false, className, ...rest }: TextAreaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(inputBase, 'resize-none py-3.5 text-[15px]', className)}
      {...rest}
    />
  )
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <dt className="shrink-0 text-sm text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}
