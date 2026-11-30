import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Header } from '@/components/Header'
import { CreatePage, HomePage, NotFoundPage, PayPage } from '@/pages'
import { FAUCET_URL } from '@/lib/network'
import { useLocation, useRouteEffects } from '@/lib/router'

const TITLES: Record<string, string> = {
  '/': 'ArcPay — Simple USDC Payments on Arc',
  '/create': 'Create Payment — ArcPay',
  '/pay': 'Pay with USDC — ArcPay',
}

/**
 * Pathname and search are passed down as props so a page that is animating out keeps
 * rendering the route it belongs to, instead of reacting to the new location.
 */
function Routes({ pathname, search }: { pathname: string; search: string }) {
  switch (pathname) {
    case '/':
      return <HomePage />
    case '/create':
      return <CreatePage />
    case '/pay':
      return <PayPage search={search} />
    default:
      return <NotFoundPage />
  }
}

export default function App() {
  const { pathname, search } = useLocation()
  useRouteEffects(pathname, TITLES[pathname] ?? 'Not found — ArcPay')

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex min-h-dvh flex-col">
        <div className="aurora" aria-hidden />
        <a
          href="#main"
          className="sr-only z-50 rounded-xl bg-accent px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="mx-auto outline-none w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <Routes pathname={pathname} search={search} />
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="shadow-[0_-1px_0_rgba(160,195,255,0.07)] px-4 pb-24 pt-8 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 text-sm text-subtle sm:flex-row sm:items-center sm:justify-between">
            <p className="text-pretty">
              ArcPay runs entirely in your browser. No accounts, no servers. Arc Testnet only, test USDC has no real
              value.
            </p>
            <a
              href={FAUCET_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-cyan transition-colors hover:text-cyan-soft"
            >
              Get test USDC
            </a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
