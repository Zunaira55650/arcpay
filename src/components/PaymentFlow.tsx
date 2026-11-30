import { useCallback, useEffect, useState } from 'react'
import { ArrowRightLeft, ExternalLink, RefreshCw, ShieldCheck, TriangleAlert, Wallet } from 'lucide-react'
import { PaymentSuccess } from '@/components/PaymentSuccess'
import { TxProgress } from '@/components/TxProgress'
import { Button, buttonClass, Card, Eyebrow, InfoRow, Notice, Skeleton } from '@/components/ui'
import { usePayment } from '@/hooks/usePayment'
import { useUsdcBalance, useWallet } from '@/hooks/useWallet'
import { cn, formatUsdcDisplay, shortAddress } from '@/lib/format'
import { ARC_NETWORK_NAME, FAUCET_URL, txUrl } from '@/lib/network'
import type { PaymentRequest } from '@/lib/paymentRequest'
import { formatUsdc } from '@/onchain-money'

const STEP_LABELS = ['Connect wallet', 'Arc Testnet', 'Confirm payment'] as const

function Stepper({ active }: { active: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Payment steps">
      {STEP_LABELS.map((label, index) => {
        const done = index < active
        const current = index === active
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col gap-2" aria-current={current ? 'step' : undefined}>
            <span className={cn('h-1.5 rounded-full transition-all duration-500', done ? 'bg-gradient-to-r from-cyan to-accent shadow-glow' : current ? 'bg-accent/50' : 'bg-black/40')} />
            <span className={cn('truncate text-xs font-medium', done || current ? 'text-ink' : 'text-subtle')}>
              {index + 1}. {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** The connect, network, balance, confirm and verify workflow for one payment request. */
export function PaymentFlow({ request }: { request: PaymentRequest }) {
  const wallet = useWallet()
  const balance = useUsdcBalance(wallet.address, wallet.isOnArc)
  const refetchBalance = balance.refetch
  const onSettled = useCallback(() => void refetchBalance(), [refetchBalance])
  const payment = usePayment(request, onSettled)
  const { state } = payment

  const activeStep = wallet.gate === 'ready' ? 2 : wallet.gate === 'wrong-network' ? 1 : 0
  const insufficient = balance.raw !== undefined && balance.raw < request.amountRaw
  const paidToSelf = wallet.address?.toLowerCase() === request.recipient.toLowerCase()
  const [verified, setVerified] = useState(false)

  // Leaving the page mid-payment would hide the outcome from the payer, so ask first.
  const busy = payment.busy
  useEffect(() => {
    if (!busy) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  if (state.phase === 'confirmed') {
    return (
      <Card className="p-5 sm:p-8">
        <PaymentSuccess request={request} hash={state.hash} blockNumber={state.blockNumber} />
      </Card>
    )
  }

  const inProgress = payment.busy
  const unresolved =
    state.phase === 'failed' &&
    (state.failure.kind === 'unconfirmed' || state.failure.kind === 'unverified') &&
    state.hash

  return (
    <Card className="flex flex-col gap-6 p-5 sm:p-8" delay={0.06}>
      <div>
        <Eyebrow>Pay with your wallet</Eyebrow>
        <h2 className="display mt-2 text-2xl font-bold">
          {inProgress ? 'Processing payment' : `Pay ${formatUsdcDisplay(request.amount)} USDC`}
        </h2>
      </div>

      {!inProgress ? <Stepper active={activeStep} /> : null}

      {inProgress ? (
        <TxProgress state={state} />
      ) : unresolved ? (
        <div className="flex flex-col gap-4">
          <Notice
            tone={state.failure.kind === 'unverified' ? 'bad' : 'warn'}
            icon={<TriangleAlert className="size-4" aria-hidden />}
          >
            <p className="font-semibold">{state.failure.title}</p>
            <p className="mt-1">{state.failure.message}</p>
          </Notice>
          <a
            href={txUrl(unresolved)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[32px] items-center gap-1.5 text-sm font-semibold text-cyan transition-colors hover:text-cyan-soft"
          >
            View transaction on explorer <ExternalLink className="size-3.5" aria-hidden />
          </a>
          {state.failure.kind === 'unconfirmed' ? (
            <Button variant="primary" size="lg" onClick={() => void payment.recheck()} icon={<RefreshCw className="size-4" aria-hidden />}>
              Check status again
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {state.phase === 'failed' ? (
            <Notice
              tone={state.failure.kind === 'rejected' ? 'neutral' : 'bad'}
              icon={<TriangleAlert className="size-4" aria-hidden />}
            >
              <p className="font-semibold">{state.failure.title}</p>
              <p className="mt-1">{state.failure.message}</p>
              {state.hash ? (
                <a
                  href={txUrl(state.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 font-semibold underline"
                >
                  View failed transaction <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : null}
            </Notice>
          ) : null}

          {wallet.gate === 'no-provider' ? (
            <>
              <Notice tone="warn" icon={<Wallet className="size-4" aria-hidden />}>
                No browser wallet was detected. Install MetaMask, then reload this page.
              </Notice>
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass('primary', 'lg')}
              >
                Get MetaMask <ExternalLink className="size-4" aria-hidden />
              </a>
            </>
          ) : null}

          {wallet.gate === 'disconnected' || wallet.gate === 'connecting' ? (
            <Button
              variant="primary"
              size="lg"
              loading={wallet.gate === 'connecting'}
              onClick={() => void wallet.connect()}
              icon={<Wallet className="size-5" aria-hidden />}
            >
              {wallet.gate === 'connecting' ? 'Waiting for wallet' : 'Connect MetaMask'}
            </Button>
          ) : null}

          {wallet.gate === 'wrong-network' ? (
            <>
              <Notice tone="warn" icon={<ArrowRightLeft className="size-4" aria-hidden />}>
                Your wallet is on a different network. Switch to {ARC_NETWORK_NAME} to pay.
              </Notice>
              <Button
                variant="primary"
                size="lg"
                loading={wallet.isSwitching}
                onClick={() => void wallet.switchToArc()}
                icon={<ArrowRightLeft className="size-5" aria-hidden />}
              >
                Switch to {ARC_NETWORK_NAME}
              </Button>
            </>
          ) : null}

          {wallet.gate === 'ready' && wallet.address ? (
            <>
              <dl className="neu-inset animate-rise divide-y divide-white/[0.06] rounded-2xl px-4">
                <InfoRow label="Paying from">
                  <span className="font-mono text-[13px]" title={wallet.address}>
                    {shortAddress(wallet.address, 8, 6)}
                  </span>
                </InfoRow>
                <InfoRow label="Your USDC balance">
                  {balance.isLoading ? (
                    <Skeleton className="w-24" />
                  ) : balance.raw !== undefined ? (
                    <span className={cn('tabular-nums', insufficient && 'text-bad')}>
                      {formatUsdcDisplay(formatUsdc(balance.raw))} USDC
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void refetchBalance()}
                      className="font-semibold text-cyan hover:text-cyan-soft"
                    >
                      Unavailable. Retry
                    </button>
                  )}
                </InfoRow>
                <InfoRow label="You pay">
                  <span className="tabular-nums">{formatUsdcDisplay(request.amount)} USDC</span>
                </InfoRow>
                <div className="py-3.5">
                  <dt className="text-sm text-muted">Recipient</dt>
                  <dd className="mt-1.5 break-all font-mono text-[13px] leading-relaxed text-ink">{request.recipient}</dd>
                </div>
                <InfoRow label="Network fee">
                  <span className="text-muted">Paid in USDC from the same balance</span>
                </InfoRow>
              </dl>

              {insufficient && balance.raw !== undefined ? (
                <Notice tone="bad" icon={<TriangleAlert className="size-4" aria-hidden />}>
                  Your balance is {formatUsdcDisplay(formatUsdc(balance.raw))} USDC, but this request needs{' '}
                  {formatUsdcDisplay(request.amount)} USDC.{' '}
                  <a href={FAUCET_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    Get test USDC
                  </a>
                </Notice>
              ) : null}
              {paidToSelf ? (
                <Notice tone="warn" icon={<TriangleAlert className="size-4" aria-hidden />}>
                  You are paying your own address. You will only spend the network fee.
                </Notice>
              ) : null}

              <label className="neu-inset flex min-h-[52px] cursor-pointer items-start gap-3 rounded-2xl p-4 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(event) => setVerified(event.target.checked)}
                  className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#2f7bff]"
                />
                <span>
                  I have checked that the recipient address and the amount of {formatUsdcDisplay(request.amount)} USDC
                  are correct.
                </span>
              </label>

              <Button
                variant="primary"
                size="lg"
                disabled={insufficient || payment.busy || !verified}
                onClick={() => void payment.pay()}
                icon={<ShieldCheck className="size-5" aria-hidden />}
              >
                {state.phase === 'failed' ? 'Try again' : `Confirm & Pay ${formatUsdcDisplay(request.amount)} USDC`}
              </Button>
              <p className="text-center text-xs text-subtle text-pretty">
                Nothing is sent until you approve it in your wallet. Arc Testnet USDC has no real-world value.
              </p>
            </>
          ) : null}
        </div>
      )}
    </Card>
  )
}
