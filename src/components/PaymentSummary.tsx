import { Check, Copy, ExternalLink, ShieldAlert } from 'lucide-react'
import { Card, Eyebrow, InfoRow, Notice } from '@/components/ui'
import { useCopy } from '@/hooks/useCopy'
import { amountTextClass, formatUsdcDisplay } from '@/lib/format'
import { addressUrl, ARC_CHAIN_ID, ARC_NETWORK_NAME, USDC } from '@/lib/network'
import type { PaymentRequest } from '@/lib/paymentRequest'

const STEPS = [
  'Connect MetaMask and switch to Arc Testnet.',
  'Check the amount and recipient above.',
  'Confirm the USDC transfer in your wallet.',
  'Wait for the on-chain receipt. Success shows only after it is confirmed.',
]

/** Public view of what is being requested. Rendered only for a fully validated request. */
export function PaymentDetails({ request }: { request: PaymentRequest }) {
  const { copied, copy } = useCopy()
  return (
    <Card className="p-5 sm:p-8">
      <Eyebrow>Payment requested</Eyebrow>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
        <span
          key={request.amount}
          className={`display text-gradient animate-tick max-w-full font-bold tabular-nums [overflow-wrap:anywhere] ${amountTextClass(formatUsdcDisplay(request.amount), 'page')}`}
          aria-label={`${request.amount} USDC`}
        >
          {formatUsdcDisplay(request.amount)}
        </span>
        <span className="text-xl font-semibold text-muted">USDC</span>
      </p>
      {request.note ? <p className="mt-3 text-lg text-ink/90 text-pretty [overflow-wrap:anywhere]">{request.note}</p> : null}

      <dl className="neu-inset mt-7 divide-y divide-white/[0.06] rounded-2xl px-4">
        <InfoRow label="Recipient">
          <span className="block max-w-[26ch] break-all font-mono text-xs leading-relaxed sm:max-w-none sm:text-[13px]">
            {request.recipient}
          </span>
          <span className="mt-1.5 flex justify-end gap-4 text-xs font-semibold text-cyan">
            <button
              type="button"
              onClick={() => void copy(request.recipient, 'Address copied')}
              className="inline-flex min-h-[32px] items-center gap-1 transition-colors hover:text-cyan-soft"
            >
              {copied ? <Check className="size-3" aria-hidden /> : <Copy className="size-3" aria-hidden />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <a
              href={addressUrl(request.recipient)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[32px] items-center gap-1 transition-colors hover:text-cyan-soft"
            >
              Explorer <ExternalLink className="size-3" aria-hidden />
            </a>
          </span>
        </InfoRow>
        {request.ref ? <InfoRow label="Reference">{request.ref}</InfoRow> : null}
        <InfoRow label="Network">
          {ARC_NETWORK_NAME} <span className="text-subtle">· chain {ARC_CHAIN_ID}</span>
        </InfoRow>
        <InfoRow label="Token">
          USDC <span className="text-subtle">· ERC-20, {USDC.decimals} decimals</span>
        </InfoRow>
      </dl>

      <div className="mt-5">
        <Notice tone="warn" icon={<ShieldAlert className="size-4" aria-hidden />}>
          <p className="font-semibold">Verify before you pay</p>
          <p className="mt-1">
            Payment links are not digitally signed, and anyone can edit the recipient or amount inside a link. Check
            both with the sender through a channel you trust before confirming in your wallet.
          </p>
        </Notice>
      </div>
    </Card>
  )
}

export function PayInstructions() {
  return (
    <Card className="p-5 sm:p-8" delay={0.12}>
      <Eyebrow>How to pay</Eyebrow>
      <ol className="mt-5 flex flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3.5 text-sm text-muted">
            <span className="neu-raised-sm grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums text-cyan">
              {index + 1}
            </span>
            <span className="pt-1 text-pretty">{step}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
