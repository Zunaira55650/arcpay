import { LogOut, Wallet } from 'lucide-react'
import { useWallet } from '@/hooks/useWallet'
import { shortAddress } from '@/lib/format'
import { Button } from '@/components/ui'

/** Header wallet control: connect when disconnected, address and disconnect when connected. */
export function WalletButton() {
  const wallet = useWallet()

  if (wallet.isConnected && wallet.address) {
    return (
      <div className="flex items-center gap-1.5">
        <span
          className="neu-inset-sm inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 font-mono text-sm text-ink transition-colors hover:text-white"
          title={wallet.address}
        >
          <span className="size-2 rounded-full bg-ok shadow-[0_0_8px_rgba(52,224,161,0.8)]" aria-hidden />
          {shortAddress(wallet.address, 6, 4)}
        </span>
        <Button variant="ghost" onClick={wallet.disconnect} aria-label="Disconnect wallet" className="!px-3">
          <LogOut className="size-4" aria-hidden />
        </Button>
      </div>
    )
  }

  return (
    <Button
      variant="primary"
      onClick={() => void wallet.connect()}
      loading={wallet.isConnecting}
      icon={<Wallet className="size-4" aria-hidden />}
    >
      {wallet.isConnecting ? (
        'Connecting'
      ) : (
        <>
          Connect<span className="hidden min-[400px]:inline"> Wallet</span>
        </>
      )}
    </Button>
  )
}
