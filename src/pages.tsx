import { useMemo, type CSSProperties } from 'react'
import { ArrowRight, BadgeCheck, Link2, QrCode, ShieldCheck, TriangleAlert, UserX, Wallet } from 'lucide-react'
import { CreateWorkspace } from '@/components/CreateWorkspace'
import { PaymentFlow } from '@/components/PaymentFlow'
import { PayInstructions, PaymentDetails } from '@/components/PaymentSummary'
import { buttonClass, Card, Eyebrow } from '@/components/ui'
import { ARC_NETWORK_NAME } from '@/lib/network'
import { parsePaymentSearch } from '@/lib/paymentRequest'
import { Link } from '@/lib/router'

const HOW_IT_WORKS = [
  {
    icon: Wallet,
    title: 'Enter the details',
    body: 'Add the recipient address, a USDC amount and an optional note.',
  },
  {
    icon: QrCode,
    title: 'Share link or QR',
    body: 'The whole request lives in the link. No account, no server, nothing stored.',
  },
  {
    icon: ShieldCheck,
    title: 'Get paid, verified',
    body: 'The payer confirms in MetaMask. Success appears only after an on-chain receipt.',
  },
] as const

const TRUST = [
  { icon: UserX, label: 'No sign-up' },
  { icon: BadgeCheck, label: 'Receipt-verified' },
  { icon: ShieldCheck, label: 'Non-custodial' },
] as const

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` })

export function HomePage() {
  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      <section className="max-w-3xl pt-2 sm:pt-8">
        <p
          className="neu-inset-sm animate-rise inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold text-cyan-soft"
          style={delay(0)}
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-cyan/60" />
            <span className="relative size-2 rounded-full bg-cyan" />
          </span>
          USDC payment requests on {ARC_NETWORK_NAME}
        </p>
        <h1
          className="display animate-rise mt-6 text-[2.6rem] font-bold leading-[1.02] text-balance sm:text-7xl"
          style={delay(0.08)}
        >
          Ask for USDC with a link.
          <span className="text-gradient block pb-1">Get paid on Arc.</span>
        </h1>
        <p className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-muted text-pretty" style={delay(0.16)}>
          Create a payment request, share the link or QR code, and let anyone pay with their wallet. No sign-up, no
          backend, just a verified USDC transfer.
        </p>
        <ul className="animate-rise mt-7 flex flex-wrap gap-2.5" style={delay(0.24)}>
          {TRUST.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="neu-raised-sm inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-ink"
            >
              <Icon className="size-3.5 text-cyan" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </section>

      <CreateWorkspace />

      <section aria-labelledby="how-heading">
        <Eyebrow>How it works</Eyebrow>
        <h2 id="how-heading" className="display mt-3 text-3xl font-bold sm:text-4xl">
          Three steps, one link
        </h2>
        <ul className="mt-9 grid gap-5 sm:grid-cols-3 sm:gap-6">
          {HOW_IT_WORKS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className="transition-transform duration-300 hover:-translate-y-1">
              <Card className="h-full p-6" delay={0.1 * index}>
                <span className="flex items-center justify-between">
                  <span className="neu-raised-sm grid size-12 place-items-center rounded-2xl text-cyan">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span aria-hidden className="display text-2xl font-bold tabular-nums text-white/10">0{index + 1}</span>
                </span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted text-pretty">{body}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

export function CreatePage() {
  return (
    <div className="flex flex-col gap-9">
      <div className="max-w-2xl">
        <Eyebrow>Create payment</Eyebrow>
        <h1 className="display mt-3 text-4xl font-bold text-balance sm:text-6xl">New payment request</h1>
        <p className="mt-4 text-lg text-muted text-pretty">
          Fill in the details, generate the request, then copy the link or let someone scan the QR code.
        </p>
      </div>
      <CreateWorkspace />
    </div>
  )
}

/** `search` is passed in by the router shell so the page keeps its own request while it animates out. */
export function PayPage({ search }: { search: string }) {
  const parsed = useMemo(() => parsePaymentSearch(search), [search])

  if (!parsed.ok) return <InvalidRequest errors={parsed.errors} />

  // Mobile order: details, payment, instructions. Desktop: details and instructions stacked beside the payment card.
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8" key={search}>
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <PaymentDetails request={parsed.request} />
      </div>
      <div className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <PaymentFlow request={parsed.request} />
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-start-2">
        <PayInstructions />
      </div>
    </div>
  )
}

export function InvalidRequest({ errors }: { errors: string[] }) {
  return (
    <div className="mx-auto max-w-xl pt-6">
      <Card className="p-6 sm:p-9">
        <span className="neu-raised-sm grid size-14 place-items-center rounded-2xl text-bad">
          <TriangleAlert className="size-7" aria-hidden />
        </span>
        <h1 className="display mt-6 text-3xl font-bold">Invalid payment request</h1>
        <p className="mt-3 text-muted text-pretty">
          This link is missing details or contains data ArcPay cannot trust, so no payment is shown. Ask the sender
          for a new link.
        </p>
        <ul className="neu-inset mt-6 flex flex-col gap-2.5 rounded-2xl p-4 text-sm text-muted">
          {errors.map((message) => (
            <li key={message} className="flex gap-2.5">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-bad" aria-hidden />
              <span className="text-pretty">{message}</span>
            </li>
          ))}
        </ul>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link to="/create" className={buttonClass('primary', 'lg')}>
            <Link2 className="size-4" aria-hidden />
            Create a request
          </Link>
          <Link to="/" className={buttonClass('secondary', 'lg')}>
            Go home
          </Link>
        </div>
      </Card>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md pt-10 text-center">
      <p className="display text-gradient text-8xl font-bold opacity-60">404</p>
      <h1 className="display mt-2 text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">That page does not exist in ArcPay.</p>
      <Link to="/" className={buttonClass('primary', 'lg', 'mt-7')}>
        Back to home <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  )
}
