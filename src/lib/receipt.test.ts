import { describe, expect, it } from 'vitest'
import { encodeAbiParameters, pad, toEventSelector, type Address, type Hex, type Log } from 'viem'
import { USDC } from '@/lib/network'
import { checkFunds, evaluateReceipt } from '@/lib/receipt'

const SENDER: Address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
const TO: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
const OTHER: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'
const HASH: Hex = `0x${'ab'.repeat(32)}`
const TRANSFER_TOPIC: Hex = toEventSelector('Transfer(address,address,uint256)')

type ReceiptLog = Log<bigint, number, false>

function transferLog(
  overrides: Partial<{ from: Address; to: Address; value: bigint; address: Address }> = {},
): ReceiptLog {
  const { from = SENDER, to = TO, value = 2_500_000n, address = USDC.address } = overrides
  return {
    address,
    topics: [TRANSFER_TOPIC, pad(from), pad(to)],
    data: encodeAbiParameters([{ type: 'uint256' }], [value]),
    blockHash: HASH,
    blockNumber: 7n,
    logIndex: 0,
    transactionHash: HASH,
    transactionIndex: 0,
    removed: false,
  }
}

function receipt(
  overrides: Partial<{ status: 'success' | 'reverted'; to: Address | null; from: Address; logs: ReceiptLog[] }> = {},
) {
  return {
    status: 'success' as const,
    blockNumber: 7n,
    to: USDC.address as Address | null,
    from: SENDER,
    logs: [transferLog()],
    ...overrides,
  }
}

const expected = { sender: SENDER, recipient: TO, amountRaw: 2_500_000n }

describe('evaluateReceipt', () => {
  it('confirms only a successful USDC transfer with the exact sender, recipient and amount', () => {
    expect(evaluateReceipt(receipt(), expected)).toEqual({ status: 'confirmed', blockNumber: 7n })
  })

  it('treats a reverted receipt as failed', () => {
    expect(evaluateReceipt(receipt({ status: 'reverted', logs: [] }), expected).status).toBe('reverted')
  })

  it('never confirms a successful receipt whose transfer does not match', () => {
    const cases: Array<[string, ReturnType<typeof receipt>]> = [
      ['wrong amount', receipt({ logs: [transferLog({ value: 1n })] })],
      ['wrong recipient', receipt({ logs: [transferLog({ to: OTHER })] })],
      ['wrong sender in event', receipt({ logs: [transferLog({ from: OTHER })] })],
      ['event from another token', receipt({ logs: [transferLog({ address: OTHER })] })],
      ['no transfer event', receipt({ logs: [] })],
      ['transaction sent to another contract', receipt({ to: OTHER })],
      ['contract creation (no to)', receipt({ to: null })],
      ['transaction from another account', receipt({ from: OTHER })],
    ]
    for (const [name, value] of cases) {
      expect(evaluateReceipt(value, expected).status, name).toBe('unverified')
    }
  })

  it('compares addresses case-insensitively', () => {
    const lower = receipt({ to: USDC.address.toLowerCase() as Address, from: SENDER.toLowerCase() as Address })
    expect(evaluateReceipt(lower, expected).status).toBe('confirmed')
  })

  it('accepts a matching event among unrelated logs', () => {
    const noise = transferLog({ from: OTHER, to: OTHER, value: 9n })
    expect(evaluateReceipt(receipt({ logs: [noise, transferLog()] }), expected).status).toBe('confirmed')
  })
})

describe('checkFunds', () => {
  const GAS_UNIT = 10n ** 12n // 1 micro-USDC expressed in 18-decimal gas units
  const fee = 50_000n * GAS_UNIT // 0.05 USDC

  it('passes when the shared pool covers amount and fee', () => {
    const verdict = checkFunds({
      balanceRaw: 10_000_000n,
      amountRaw: 2_500_000n,
      nativeBalanceRaw: 10_000_000n * GAS_UNIT,
      feeRaw: fee,
    })
    expect(verdict).toEqual({ ok: true })
  })

  it('fails on insufficient USDC', () => {
    expect(
      checkFunds({ balanceRaw: 1_000_000n, amountRaw: 2_000_000n, nativeBalanceRaw: 1_000_000n * GAS_UNIT, feeRaw: fee }),
    ).toEqual({ ok: false, reason: 'insufficient-usdc' })
  })

  it('fails when nothing is left for the network fee', () => {
    expect(
      checkFunds({
        balanceRaw: 2_000_000n,
        amountRaw: 2_000_000n,
        nativeBalanceRaw: 2_000_000n * GAS_UNIT,
        feeRaw: fee,
      }),
    ).toEqual({ ok: false, reason: 'insufficient-gas' })
  })

  it('compares the 6-decimal and 18-decimal views at the right scale', () => {
    expect(
      checkFunds({ balanceRaw: 1_000_000n, amountRaw: 1_000_000n, nativeBalanceRaw: 1_000_000n * GAS_UNIT, feeRaw: 1n }),
    ).toEqual({ ok: false, reason: 'insufficient-gas' })
    expect(
      checkFunds({ balanceRaw: 1_000_000n, amountRaw: 1_000_000n, nativeBalanceRaw: 1_000_000n * GAS_UNIT, feeRaw: 0n }),
    ).toEqual({ ok: true })
  })
})
