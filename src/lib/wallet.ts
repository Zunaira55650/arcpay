export type WalletGate =
  | 'no-provider'
  | 'disconnected'
  | 'connecting'
  | 'wrong-network'
  | 'ready'

export interface WalletSnapshot {
  hasProvider: boolean
  isConnected: boolean
  isConnecting: boolean
  chainId: number | undefined
  expectedChainId: number
}

/** Reduces raw wagmi account state to the single step the user must act on next. */
export function deriveWalletGate(wallet: WalletSnapshot): WalletGate {
  if (wallet.isConnecting) return 'connecting'
  if (!wallet.isConnected) return wallet.hasProvider ? 'disconnected' : 'no-provider'
  if (wallet.chainId !== wallet.expectedChainId) return 'wrong-network'
  return 'ready'
}
