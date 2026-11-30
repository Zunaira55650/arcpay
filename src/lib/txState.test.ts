import { describe, expect, it } from 'vitest'
import type { Hex } from 'viem'
import { ARC_CHAIN_ID } from '@/lib/network'
import {
  canStartPayment,
  initialPaymentState,
  isBusy,
  paymentReducer,
  type PaymentAction,
  type PaymentState,
} from '@/lib/paymentMachine'
import { classifyTxError, classifyWaitError, FAILURES } from '@/lib/txErrors'
import { deriveWalletGate } from '@/lib/wallet'

const HASH: Hex = `0x${'cd'.repeat(32)}`

const run = (actions: PaymentAction[], from: PaymentState = initialPaymentState) =>
  actions.reduce(paymentReducer, from)

describe('deriveWalletGate', () => {
  const base = { hasProvider: true, isConnected: false, isConnecting: false, chainId: undefined, expectedChainId: ARC_CHAIN_ID }

  it('walks the connect, switch, ready sequence', () => {
    expect(deriveWalletGate({ ...base, hasProvider: false })).toBe('no-provider')
    expect(deriveWalletGate(base)).toBe('disconnected')
    expect(deriveWalletGate({ ...base, isConnecting: true })).toBe('connecting')
    expect(deriveWalletGate({ ...base, isConnected: true, chainId: 1 })).toBe('wrong-network')
    expect(deriveWalletGate({ ...base, isConnected: true, chainId: ARC_CHAIN_ID })).toBe('ready')
  })
})

describe('payment state machine', () => {
  it('only reaches confirmed through every step', () => {
    const state = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'confirmed', hash: HASH, blockNumber: 5n },
    ])
    expect(state.phase).toBe('confirmed')
  })

  it('cannot jump to confirmed from a wallet hash alone', () => {
    expect(run([{ type: 'confirmed', hash: HASH, blockNumber: 1n }]).phase).toBe('idle')
    expect(run([{ type: 'start' }, { type: 'confirmed', hash: HASH, blockNumber: 1n }]).phase).toBe('checking')
    expect(run([{ type: 'start' }, { type: 'prompt' }, { type: 'submitted', hash: HASH }]).phase).toBe('pending')
  })

  it('blocks duplicate attempts while busy', () => {
    const busy = run([{ type: 'start' }, { type: 'prompt' }])
    expect(isBusy(busy)).toBe(true)
    expect(canStartPayment(busy)).toBe(false)
    expect(paymentReducer(busy, { type: 'start' })).toBe(busy)
  })

  it('allows a retry after a rejected prompt or a revert', () => {
    const rejected = run([{ type: 'start' }, { type: 'prompt' }, { type: 'failed', failure: FAILURES.rejected }])
    expect(canStartPayment(rejected)).toBe(true)
    expect(run([{ type: 'reset' }], rejected).phase).toBe('idle')

    const reverted = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'failed', failure: FAILURES.reverted, hash: HASH },
    ])
    expect(canStartPayment(reverted)).toBe(true)
  })

  it('never lets an unconfirmed transaction be paid twice', () => {
    const unconfirmed = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'failed', failure: FAILURES.unconfirmed, hash: HASH },
    ])
    expect(canStartPayment(unconfirmed)).toBe(false)
    expect(paymentReducer(unconfirmed, { type: 'start' })).toBe(unconfirmed)
    expect(paymentReducer(unconfirmed, { type: 'reset' })).toBe(unconfirmed)
    expect(paymentReducer(unconfirmed, { type: 'recheck' })).toEqual({ phase: 'pending', hash: HASH })
  })

  it('never lets a mined-but-unverified payment be paid twice or marked paid', () => {
    const unverified = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'failed', failure: FAILURES.unverified, hash: HASH },
    ])
    expect(unverified.phase).toBe('failed')
    expect(canStartPayment(unverified)).toBe(false)
    expect(paymentReducer(unverified, { type: 'recheck' })).toBe(unverified)
    expect(paymentReducer(unverified, { type: 'reset' })).toBe(unverified)
  })

  it('allows a retry after a replaced or cancelled transaction, which never executed', () => {
    const replaced = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'failed', failure: FAILURES.replaced, hash: HASH },
    ])
    expect(canStartPayment(replaced)).toBe(true)
  })

  it('locks a confirmed payment', () => {
    const confirmed = run([
      { type: 'start' },
      { type: 'prompt' },
      { type: 'submitted', hash: HASH },
      { type: 'confirmed', hash: HASH, blockNumber: 1n },
    ])
    expect(canStartPayment(confirmed)).toBe(false)
    expect(paymentReducer(confirmed, { type: 'reset' })).toBe(confirmed)
    expect(paymentReducer(confirmed, { type: 'start' })).toBe(confirmed)
  })
})

describe('classifyTxError', () => {
  it('detects wallet rejection by code, name and message', () => {
    expect(classifyTxError({ code: 4001, message: 'x' }).kind).toBe('rejected')
    expect(classifyTxError({ name: 'UserRejectedRequestError', message: 'x' }).kind).toBe('rejected')
    expect(classifyTxError(new Error('MetaMask Tx Signature: User denied transaction signature.')).kind).toBe('rejected')
  })

  it('walks the cause chain', () => {
    const error = { name: 'TransactionExecutionError', message: 'outer', cause: { code: 4001, message: 'inner' } }
    expect(classifyTxError(error).kind).toBe('rejected')
  })

  it('classifies balance, gas, network, chain and revert errors', () => {
    expect(classifyTxError(new Error('ERC20: transfer amount exceeds balance')).kind).toBe('insufficient-usdc')
    expect(classifyTxError(new Error('insufficient funds for gas * price + value')).kind).toBe('insufficient-gas')
    expect(classifyTxError({ name: 'HttpRequestError', message: 'HTTP request failed' }).kind).toBe('network')
    expect(classifyTxError({ name: 'ChainMismatchError', message: 'mismatch' }).kind).toBe('wrong-network')
    expect(classifyTxError(new Error('execution reverted: blocked')).kind).toBe('reverted')
  })

  it('classifies receipt-wait errors', () => {
    expect(classifyWaitError({ name: 'TransactionReplacedError', message: 'Transaction was cancelled.' })).toBe(FAILURES.replaced)
    expect(classifyWaitError({ name: 'WaitForTransactionReceiptTimeoutError', message: 'timed out' })).toBe(FAILURES.unconfirmed)
    expect(classifyWaitError(new Error('rpc down'))).toBe(FAILURES.unconfirmed)
  })

  it('falls back to a generic failure', () => {
    expect(classifyTxError(undefined).kind).toBe('unknown')
    expect(classifyTxError('???').kind).toBe('unknown')
  })
})
