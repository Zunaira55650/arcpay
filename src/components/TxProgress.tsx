import { Check, ExternalLink, Loader2 } from 'lucide-react'
import type { PaymentState } from '@/lib/paymentMachine'
import { txUrl } from '@/lib/network'
import { cn } from '@/lib/format'

type StepStatus = 'done' | 'active' | 'todo'

interface Step {
  label: string
  detail: string
  status: StepStatus
}

function buildSteps(state: PaymentState): Step[] {
  const phase = state.phase
  const rank = phase === 'checking' ? 0 : phase === 'awaiting-wallet' ? 1 : 2
  const status = (index: number, doneAt: number): StepStatus =>
    rank >= doneAt ? 'done' : rank === index ? 'active' : 'todo'
  return [
    { label: 'Checking balance and fees', detail: 'Reading your live USDC balance on Arc Testnet.', status: status(0, 1) },
    { label: 'Awaiting wallet confirmation', detail: 'Review and approve the transfer in MetaMask.', status: status(1, 2) },
    {
      label: 'Transaction submitted',
      detail: 'Your wallet sent the transaction to the network.',
      status: rank >= 2 ? 'done' : 'todo',
    },
    {
      label: 'Waiting for on-chain confirmation',
      detail: 'Payment is only complete once the receipt confirms.',
      status: rank >= 2 ? 'active' : 'todo',
    },
  ]
}

/** Honest progress: every step is driven by real wallet and receipt state, never a timer. */
export function TxProgress({ state }: { state: PaymentState }) {
  const steps = buildSteps(state)
  const hash = state.phase === 'pending' ? state.hash : undefined
  return (
    <div className="flex flex-col gap-5" role="status" aria-live="polite">
      <ol className="flex flex-col">
        {steps.map((step, index) => (
          <li key={step.label} className="animate-rise relative flex gap-4 pb-6 last:pb-0" style={{ animationDelay: `${index * 0.07}s` }}>
            {index < steps.length - 1 ? (
              <span
                aria-hidden
                className={cn(
                  'absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5',
                  step.status === 'done' ? 'bg-gradient-to-b from-cyan/70 to-accent/60' : 'bg-black/40',
                )}
              />
            ) : null}
            <span
              className={cn(
                'relative grid size-9 shrink-0 place-items-center rounded-full',
                step.status === 'done' && 'neu-inset-sm text-cyan',
                step.status === 'active' && 'neu-primary animate-pulse-ring text-white',
                step.status === 'todo' && 'neu-inset-sm text-subtle',
              )}
            >
              {step.status === 'done' ? (
                <Check className="size-4" aria-hidden />
              ) : step.status === 'active' ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <span className="text-xs tabular-nums">{index + 1}</span>
              )}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn('text-sm font-semibold', step.status === 'todo' ? 'text-subtle' : 'text-ink')}>{step.label}</p>
              {step.status !== 'todo' ? <p className="mt-0.5 text-sm text-muted text-pretty">{step.detail}</p> : null}
            </div>
          </li>
        ))}
      </ol>

      {hash ? (
        <div className="neu-inset animate-rise rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-subtle">Transaction hash</p>
          <p className="mt-1.5 font-mono text-xs text-muted [overflow-wrap:anywhere]">{hash}</p>
          <a
            href={txUrl(hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-[32px] items-center gap-1.5 text-sm font-semibold text-cyan transition-colors hover:text-cyan-soft"
          >
            Track on explorer <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      ) : null}
    </div>
  )
}
