import { erc20Abi, parseEventLogs, type Address, type TransactionReceipt } from 'viem'
import { Amount, usdcToGasToken } from '@/onchain-money'
import { ARC_CHAIN_ID, USDC } from '@/lib/network'

export interface ExpectedTransfer {
  /** The connected account that sent the payment. */
  sender: Address
  recipient: Address
  /** Amount in 6-decimal USDC smallest units. */
  amountRaw: bigint
}

export type ReceiptVerdict =
  | { status: 'confirmed'; blockNumber: bigint }
  | { status: 'reverted'; blockNumber: bigint }
  /** Mined successfully, but not the transfer we asked for. Never treated as paid. */
  | { status: 'unverified'; blockNumber: bigint }

type ReceiptLike = Pick<TransactionReceipt, 'status' | 'logs' | 'blockNumber' | 'to' | 'from'>

const same = (a: string | null | undefined, b: string): boolean => a?.toLowerCase() === b.toLowerCase()

/**
 * A payment is "confirmed" only when ALL of these hold:
 * - the receipt status is success,
 * - the transaction targeted the configured USDC contract and came from the expected sender,
 * - that USDC contract emitted a Transfer(sender, recipient, amount) event with the exact values.
 */
export function evaluateReceipt(receipt: ReceiptLike, expected: ExpectedTransfer): ReceiptVerdict {
  if (receipt.status !== 'success') {
    return { status: 'reverted', blockNumber: receipt.blockNumber }
  }
  const unverified: ReceiptVerdict = { status: 'unverified', blockNumber: receipt.blockNumber }
  if (!same(receipt.to, USDC.address) || !same(receipt.from, expected.sender)) return unverified

  try {
    const events = parseEventLogs({
      abi: erc20Abi,
      eventName: 'Transfer',
      logs: receipt.logs,
      strict: true,
    })
    const matched = events.some(
      (event) =>
        same(event.address, USDC.address) &&
        same(event.args.from, expected.sender) &&
        same(event.args.to, expected.recipient) &&
        event.args.value === expected.amountRaw,
    )
    return matched ? { status: 'confirmed', blockNumber: receipt.blockNumber } : unverified
  } catch {
    return unverified
  }
}

export interface FundsInput {
  /** ERC-20 USDC balance, 6 decimals. */
  balanceRaw: bigint
  /** Requested amount, 6 decimals. */
  amountRaw: bigint
  /** Native (gas-token) view of the same pool, 18 decimals. */
  nativeBalanceRaw: bigint
  /** Worst-case network fee, 18 decimals. */
  feeRaw: bigint
}

export type FundsVerdict =
  | { ok: true }
  | { ok: false; reason: 'insufficient-usdc' | 'insufficient-gas' }

/**
 * Arc's ERC-20 USDC and native gas balance are one pool. The payment amount and
 * the network fee both draw from it, so both must fit.
 */
export function checkFunds(input: FundsInput): FundsVerdict {
  if (input.balanceRaw < input.amountRaw) return { ok: false, reason: 'insufficient-usdc' }
  const amountAsGas = usdcToGasToken(ARC_CHAIN_ID, Amount.fromRaw(input.amountRaw, USDC.decimals)).raw
  if (input.nativeBalanceRaw < amountAsGas + input.feeRaw) return { ok: false, reason: 'insufficient-gas' }
  return { ok: true }
}
