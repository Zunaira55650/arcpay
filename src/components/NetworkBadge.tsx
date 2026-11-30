import { ARC_NETWORK_NAME } from '@/lib/network'
import { useWallet } from '@/hooks/useWallet'
import { cn } from '@/lib/format'

/** Shows which network the app targets and whether the connected wallet matches it. */
export function NetworkBadge() {
  const { isConnected, isOnArc } = useWallet()
  const mismatch = isConnected && !isOnArc
  return (
    <span
      className={cn(
        'neu-inset-sm inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold',
        mismatch ? 'text-warn' : 'text-muted',
      )}
      title={mismatch ? 'Your wallet is on a different network' : undefined}
    >
      <span className="relative flex size-2" aria-hidden>
        {isOnArc ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok/60" /> : null}
        <span className={cn('relative size-2 rounded-full', mismatch ? 'bg-warn' : isOnArc ? 'bg-ok' : 'bg-cyan shadow-glow-cyan')} />
      </span>
      {mismatch ? 'Wrong network' : ARC_NETWORK_NAME}
    </span>
  )
}
