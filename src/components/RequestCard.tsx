import { ArrowRight, Check, Copy, QrCode, Share2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { BrandMark } from '@/components/Brand'
import { PaymentQr } from '@/components/PaymentQr'
import { Badge, Button, buttonClass, Card, Eyebrow, Notice, Skeleton } from '@/components/ui'
import { useCopy } from '@/hooks/useCopy'
import { shareLink } from '@/lib/clipboard'
import { amountTextClass, formatUsdcDisplay, shortAddress } from '@/lib/format'
import { ARC_NETWORK_NAME } from '@/lib/network'
import { buildPaymentPath, isLocalBase, type PaymentRequest } from '@/lib/paymentRequest'
import { Link } from '@/lib/router'

export interface DraftPreview {
  recipient: string | null
  amount: string | null
  note: string
  ref: string
}

interface RequestCardProps {
  draft: DraftPreview
  /** Present once the request has been generated. */
  generated: PaymentRequest | null
  /** Shareable URL. Null while the share base is still resolving. */
  url: string | null
  shareBase: string | null
  onReset: () => void
}

/** Live preview of the request, becoming the shareable card (QR, link, actions) after generation. */
export function RequestCard({ draft, generated, url, shareBase, onReset }: RequestCardProps) {
  const { copied, copy } = useCopy()
  const recipient = generated?.recipient ?? draft.recipient
  const amount = generated?.amount ?? draft.amount
  const note = generated?.note ?? draft.note
  const ref = generated?.ref ?? draft.ref
  const ready = Boolean(generated && url)

  const handleShare = async () => {
    if (!generated || !url) return
    const outcome = await shareLink({
      title: `Payment request: ${generated.amount} USDC`,
      text: generated.note || `Pay ${generated.amount} USDC on ${ARC_NETWORK_NAME} with ArcPay`,
      url,
    })
    if (outcome === 'unsupported') {
      await copy(url, 'Sharing is not available here. Link copied instead.')
    }
  }

  return (
    <Card className="overflow-hidden" delay={0.08}>
      <div className="flex items-center justify-between gap-3 bg-white/[0.02] px-5 py-4 shadow-[0_1px_0_rgba(160,195,255,0.07)] sm:px-6">
        <span className="flex items-center gap-2.5">
          <BrandMark className="size-7" />
          <span className="display text-base font-bold">ArcPay</span>
        </span>
        {generated ? <Badge tone="ok">Ready to share</Badge> : <Badge>Live preview</Badge>}
      </div>

      <div className="px-5 pb-6 pt-6 sm:px-6">
        <Eyebrow>Payment request</Eyebrow>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-ink">
          <span
            key={amount ?? 'empty'}
            className={`display animate-tick max-w-full font-bold tabular-nums [overflow-wrap:anywhere] ${amountTextClass(amount ? formatUsdcDisplay(amount) : '0.00')} ${amount ? 'text-gradient' : 'text-white/20'}`}
            aria-label={amount ? `${amount} USDC` : 'No amount yet'}
          >
            {amount ? formatUsdcDisplay(amount) : '0.00'}
          </span>
          <span className="text-lg font-semibold text-muted">USDC</span>
        </p>

        <dl className="neu-inset mt-6 divide-y divide-white/[0.06] rounded-2xl px-4">
          <div className="flex items-start justify-between gap-4 py-3">
            <dt className="text-sm text-muted">Pay to</dt>
            <dd className="font-mono text-sm text-ink" title={recipient ?? undefined}>
              {recipient ? shortAddress(recipient) : <span className="text-subtle">Recipient address</span>}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4 py-3">
            <dt className="text-sm text-muted">For</dt>
            <dd className="min-w-0 text-right text-sm text-ink [overflow-wrap:anywhere]">
              {note || <span className="text-subtle">No description</span>}
            </dd>
          </div>
          {ref ? (
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-sm text-muted">Reference</dt>
              <dd className="min-w-0 text-right text-sm text-ink [overflow-wrap:anywhere]">{ref}</dd>
            </div>
          ) : null}
          <div className="flex items-start justify-between gap-4 py-3">
            <dt className="text-sm text-muted">Network</dt>
            <dd className="text-sm text-ink">{ARC_NETWORK_NAME}</dd>
          </div>
        </dl>

        {generated ? (
          <div className="animate-rise mt-7 flex flex-col items-center gap-5">
            {url ? (
              <PaymentQr value={url} />
            ) : (
              <div className="neu-inset grid h-[232px] w-[232px] max-w-full place-items-center rounded-2xl text-sm text-subtle">
                <span role="status" className="flex flex-col items-center gap-3">
                  <Skeleton className="h-28 w-28 rounded-xl" />
                  Preparing QR code
                </span>
              </div>
            )}
            <p className="text-center text-xs text-subtle">Scan with a phone camera or open the link below.</p>

            <div className="w-full">
              <label htmlFor="payment-url" className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-subtle">
                Payment link
              </label>
              <textarea
                id="payment-url"
                readOnly
                rows={3}
                value={url ?? 'Preparing link…'}
                onFocus={(event) => event.currentTarget.select()}
                className="neu-field w-full resize-none rounded-2xl p-3.5 font-mono text-xs leading-relaxed text-muted [overflow-wrap:anywhere]"
              />
            </div>

            <p className="text-center text-xs leading-relaxed text-subtle text-pretty">
              The link contains the request details and is not signed, so it can be edited. Share it only with the
              person who should pay.
            </p>

            {shareBase && isLocalBase(shareBase) ? (
              <Notice tone="warn" icon={<TriangleAlert className="size-4" aria-hidden />}>
                This link points to localhost, so it only works on this device. Deploy ArcPay to a public URL to
                share requests with other people.
              </Notice>
            ) : null}

            <div className="grid w-full gap-2 sm:grid-cols-2">
              <Button
                variant="primary"
                disabled={!ready}
                onClick={() => url && void copy(url, 'Payment link copied')}
                icon={copied ? <Check className="size-4 animate-pop" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              >
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
              <Button disabled={!ready} onClick={() => void handleShare()} icon={<Share2 className="size-4" aria-hidden />}>
                Share
              </Button>
              {/* Internal navigation: stays inside the current frame and keeps every query parameter. */}
              <Link to={buildPaymentPath(generated)} className={buttonClass('secondary', 'md', 'sm:col-span-2')}>
                <ArrowRight className="size-4" aria-hidden />
                Open Payment Page
              </Link>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                onReset()
                toast('Started a new request')
              }}
            >
              Create another request
            </Button>
          </div>
        ) : (
          <div className="neu-inset mt-6 flex flex-col items-center gap-3 rounded-2xl px-6 py-10 text-center">
            <span className="neu-raised-sm grid size-14 place-items-center rounded-2xl text-cyan">
              <QrCode className="size-7" aria-hidden />
            </span>
            <p className="max-w-[28ch] text-sm text-muted text-pretty">
              Your QR code and shareable link appear here after you generate the request.
            </p>
          </div>
        )}
      </div>
    </Card>
  )
}
