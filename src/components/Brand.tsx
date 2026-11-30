import { cn } from '@/lib/format'

/** Logo mark on a small raised plate. Pass a size class such as `size-7`. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('neu-raised-sm grid shrink-0 place-items-center rounded-xl', className ?? 'size-9')}>
      <svg viewBox="0 0 32 32" className="size-[62%]" aria-hidden>
        <path d="M8 24 16 7l8 17h-4.2L16 15.6 12.2 24Z" fill="#4f9bff" />
        <circle cx="16" cy="23" r="2" fill="#4fd8f5" />
      </svg>
    </span>
  )
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-3">
      <BrandMark />
      <span className="display text-xl font-bold tracking-tight text-ink">
        Arc<span className="text-accent-hi">Pay</span>
      </span>
    </span>
  )
}
