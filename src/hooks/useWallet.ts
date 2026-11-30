import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { erc20Abi, type Address } from 'viem'
import { useAccount, useConnect, useDisconnect, useReadContract, useSwitchChain } from 'wagmi'
import { ARC_CHAIN_ID, USDC } from '@/lib/network'
import { classifyTxError } from '@/lib/txErrors'
import { deriveWalletGate, type WalletGate } from '@/lib/wallet'

export interface UseWallet {
  address: Address | undefined
  gate: WalletGate
  isConnected: boolean
  isConnecting: boolean
  isOnArc: boolean
  isSwitching: boolean
  connect: () => Promise<void>
  disconnect: () => void
  switchToArc: () => Promise<void>
}

/** Wallet connection, network gate and actions. MetaMask (or another injected wallet) only. */
export function useWallet(): UseWallet {
  const { address, isConnected, isConnecting, isReconnecting, chainId } = useAccount()
  const { connectors, connectAsync, isPending: isConnectPending } = useConnect()
  const { disconnect } = useDisconnect()
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain()

  const connector = useMemo(
    () =>
      connectors.find((c) => c.id === 'io.metamask' || c.name.toLowerCase() === 'metamask') ??
      connectors.find((c) => c.type === 'injected'),
    [connectors],
  )

  const hasProvider =
    typeof window !== 'undefined' &&
    (Boolean((window as { ethereum?: unknown }).ethereum) ||
      connectors.some((c) => c.type === 'injected' && c.id !== 'injected'))

  const gate = deriveWalletGate({
    hasProvider,
    isConnected,
    isConnecting: isConnecting || isReconnecting || isConnectPending,
    chainId,
    expectedChainId: ARC_CHAIN_ID,
  })

  const connect = useCallback(async () => {
    if (!connector) {
      toast.error('No browser wallet found. Install MetaMask to continue.')
      return
    }
    try {
      await connectAsync({ connector, chainId: ARC_CHAIN_ID })
    } catch (error) {
      const failure = classifyTxError(error)
      if (failure.kind === 'rejected') toast('Wallet connection cancelled.')
      else toast.error('Could not connect to your wallet. Try again.')
    }
  }, [connector, connectAsync])

  const switchToArc = useCallback(async () => {
    try {
      await switchChainAsync({ chainId: ARC_CHAIN_ID })
    } catch (error) {
      const failure = classifyTxError(error)
      if (failure.kind === 'rejected') toast('Network switch cancelled.')
      else toast.error('Could not switch network. Add Arc Testnet in your wallet and retry.')
    }
  }, [switchChainAsync])

  return {
    address,
    gate,
    isConnected,
    isConnecting: gate === 'connecting',
    isOnArc: isConnected && chainId === ARC_CHAIN_ID,
    isSwitching,
    connect,
    disconnect: () => disconnect(),
    switchToArc,
  }
}

/** ERC-20 USDC balance (6 decimals). On Arc this is the user's single USDC balance. */
export function useUsdcBalance(address: Address | undefined, enabled: boolean) {
  const query = useReadContract({
    address: USDC.address,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: ARC_CHAIN_ID,
    query: { enabled: Boolean(address) && enabled, refetchInterval: 15_000 },
  })
  return {
    raw: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
