import { BadgeCheck, ExternalLink, Home } from 'lucide-react'
import { Badge, buttonClass, InfoRow } from '@/components/ui'
import { formatUsdcDisplay } from '@/lib/format'
import { ARC_NETWORK_NAME, txUrl } from '@/lib/network'
import type { PaymentRequest } from '@/lib/paymentRequest'
import { Link } from '@/lib/router'

interface PaymentSuccessProps {
  request: PaymentRequest
  hash: string
  blockNumber: bigint
}

/** Rendered only after a confirmed, successful receipt. */
export function PaymentSuccess({ request, hash, blockNumber }: PaymentSuccessProps) {
  return (
    <div className="flex flex-col gap-7" role="status">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="neu-raised animate-pop relative grid size-24 place-items-center rounded-full shadow-[0_0_40px_-6px_rgba(52,224,161,0.45)]">
          <span
            aria-hidden
            className="absolute inset-0 animate-pulse-ring rounded-full text-ok"
            style={{ animationIterationCount: 2, animationDelay: '0.9s', boxShadow: '0 0 0 0 rgba(52,224,161,0.5)' }}
          />
          <svg viewBox="0 0 64 64" className="size-14" fill="none" aria-hidden>
            <circle
              className="draw-circle"
              cx="32"
              cy="32"
              r="27"
              stroke="#34e0a1"
              strokeWidth="3"
              strokeLinecap="round"
              style={{ transformOrigin: 'center', transform: 'rotate(-90deg)' }}
            />
            <path
              className="draw-check"
              d="M20 33.5 28.5 42 44 24"
              stroke="#34e0a1"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h2 className="display animate-rise text-3xl font-bold" style={{ animationDelay: '0.45s' }}>
          Payment completed
        </h2>
        <p className="animate-rise text-muted" style={{ animationDelay: '0.55s' }}>
          Confirmed on {ARC_NETWORK_NAME}.
        </p>
        <Badge tone="ok">
          <BadgeCheck className="size-3.5" aria-hidden />
          USDC transfer verified on-chain
        </Badge>
      </div>

      <p className="animate-rise text-center" style={{ animationDelay: '0.65s' }}>
        <span className="display text-gradient text-3xl font-bold tabular-nums [overflow-wrap:anywhere] sm:text-4xl">
          {formatUsdcDisplay(request.amount)}
        </span>{' '}
        <span className="text-lg font-semibold text-muted">USDC</span>
      </p>

      <dl className="neu-inset animate-rise divide-y divide-white/[0.06] rounded-2xl px-4" style={{ animationDelay: '0.75s' }}>
        <InfoRow label="Recipient">
          <span className="font-mono text-xs">{request.recipient}</span>
        </InfoRow>
        <InfoRow label="Block">
          <span className="tabular-nums">{blockNumber.toString()}</span>
        </InfoRow>
        <InfoRow label="Transaction">
          <span className="font-mono text-xs">{hash}</span>
        </InfoRow>
      </dl>

      <div className="animate-rise grid gap-3 sm:grid-cols-2" style={{ animationDelay: '0.85s' }}>
        <a
          href={txUrl(hash)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('primary', 'lg')}
        >
          <ExternalLink className="size-4" aria-hidden />
          View on Explorer
        </a>
        <Link to="/" className={buttonClass('secondary', 'lg')}>
          <Home className="size-4" aria-hidden />
          Return Home
        </Link>
      </div>
    </div>
  )
}
