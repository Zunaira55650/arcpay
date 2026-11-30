import type { Hex } from 'viem'
import type { TxFailure } from '@/lib/txErrors'

export type PaymentState =
  | { phase: 'idle' }
  | { phase: 'checking' }
  | { phase: 'awaiting-wallet' }
  | { phase: 'pending'; hash: Hex }
  | { phase: 'confirmed'; hash: Hex; blockNumber: bigint }
  | { phase: 'failed'; failure: TxFailure; hash?: Hex }

export type PaymentAction =
  | { type: 'start' }
  | { type: 'prompt' }
  | { type: 'submitted'; hash: Hex }
  | { type: 'confirmed'; hash: Hex; blockNumber: bigint }
  | { type: 'failed'; failure: TxFailure; hash?: Hex }
  | { type: 'recheck' }
  | { type: 'reset' }

export const initialPaymentState: PaymentState = { phase: 'idle' }

/**
 * A submitted transaction whose outcome is unknown (or mined but unverified) must be inspected,
 * never blindly re-sent. Reverted, rejected and replaced attempts are safe to retry.
 */
const hasUnresolvedHash = (state: PaymentState): boolean =>
  state.phase === 'failed' &&
  (state.failure.kind === 'unconfirmed' || state.failure.kind === 'unverified') &&
  state.hash !== undefined

export function canStartPayment(state: PaymentState): boolean {
  if (state.phase === 'idle') return true
  return state.phase === 'failed' && !hasUnresolvedHash(state)
}

export const isBusy = (state: PaymentState): boolean =>
  state.phase === 'checking' || state.phase === 'awaiting-wallet' || state.phase === 'pending'

/** Pure transition table. Invalid transitions are ignored, which blocks duplicate attempts. */
export function paymentReducer(state: PaymentState, action: PaymentAction): PaymentState {
  switch (action.type) {
    case 'start':
      return canStartPayment(state) ? { phase: 'checking' } : state
    case 'prompt':
      return state.phase === 'checking' ? { phase: 'awaiting-wallet' } : state
    case 'submitted':
      return state.phase === 'awaiting-wallet' ? { phase: 'pending', hash: action.hash } : state
    case 'confirmed':
      return state.phase === 'pending'
        ? { phase: 'confirmed', hash: action.hash, blockNumber: action.blockNumber }
        : state
    case 'failed':
      return isBusy(state) ? { phase: 'failed', failure: action.failure, hash: action.hash } : state
    case 'recheck':
      return state.phase === 'failed' && state.failure.kind === 'unconfirmed' && state.hash
        ? { phase: 'pending', hash: state.hash }
        : state
    case 'reset':
      return state.phase === 'failed' && !hasUnresolvedHash(state) ? { phase: 'idle' } : state
  }
}
