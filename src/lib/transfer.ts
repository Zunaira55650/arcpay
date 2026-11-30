import { erc20Abi } from 'viem'
import { ARC_CHAIN_ID, USDC } from '@/lib/network'
import type { PaymentRequest } from '@/lib/paymentRequest'

/**
 * The one place that decides what a payment sends: `USDC.transfer(recipient, amountRaw)` on the
 * configured Arc Testnet USDC contract. Gas estimation and the wallet request both use it, so the
 * recipient and amount that were displayed are exactly the ones that are signed.
 */
export function transferParams(request: Pick<PaymentRequest, 'recipient' | 'amountRaw'>) {
  return {
    address: USDC.address,
    abi: erc20Abi,
    functionName: 'transfer',
    args: [request.recipient, request.amountRaw],
  } as const
}

export function transferRequest(request: Pick<PaymentRequest, 'recipient' | 'amountRaw'>) {
  return { ...transferParams(request), chainId: ARC_CHAIN_ID } as const
}
