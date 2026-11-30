import { motion } from 'framer-motion'
import { Link, useLocation } from '@/lib/router'
import { cn } from '@/lib/format'
import { Wordmark } from '@/components/Brand'
import { NetworkBadge } from '@/components/NetworkBadge'
import { WalletButton } from '@/components/WalletButton'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/create', label: 'Create Payment' },
] as const

/** Nav links with a raised pill that glides between the active items. */
function NavLinks({ pillId, label, className }: { pillId: string; label: string; className?: string }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label={label} className={cn('neu-inset items-center gap-1 rounded-2xl p-1', className)}>
      {NAV.map((item) => {
        const active = pathname === item.to
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex min-h-[40px] items-center whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors duration-200',
              active ? 'text-white' : 'text-muted hover:text-ink',
            )}
          >
            {active ? (
              <motion.span
                layoutId={pillId}
                aria-hidden
                className="neu-raised-sm absolute inset-0 rounded-xl"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="relative">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-bg/80 shadow-[0_10px_30px_-14px_rgba(1,4,14,0.9)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <Link to="/" aria-label="ArcPay home" className="rounded-lg transition-transform duration-300 hover:scale-[1.03]">
            <Wordmark />
          </Link>
          <NavLinks pillId="nav-pill-desktop" label="Primary" className="hidden sm:flex" />
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:block">
            <NetworkBadge />
          </div>
          <WalletButton />
        </div>
        <div className="flex w-full items-center justify-between gap-3 sm:hidden">
          <NavLinks pillId="nav-pill-mobile" label="Primary mobile" className="flex overflow-x-auto" />
          <span className="md:hidden">
            <NetworkBadge />
          </span>
        </div>
      </div>
    </header>
  )
}
