import { describe, expect, it } from 'vitest'
import { USDC } from '@/lib/network'
import {
  MAX_NOTE_LENGTH,
  MAX_REF_LENGTH,
  normalizeText,
  validateAmount,
  validateNote,
  validateRecipient,
  validateRef,
} from '@/lib/validation'

const ADDRESS = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'

describe('validateRecipient', () => {
  it('accepts checksummed and lowercase addresses', () => {
    expect(validateRecipient(ADDRESS)).toEqual({ ok: true, value: ADDRESS })
    expect(validateRecipient(ADDRESS.toLowerCase())).toEqual({ ok: true, value: ADDRESS })
    expect(validateRecipient(`  ${ADDRESS}  `).ok).toBe(true)
  })

  it('rejects empty, malformed and wrong-length input', () => {
    expect(validateRecipient('').ok).toBe(false)
    expect(validateRecipient('hello').ok).toBe(false)
    expect(validateRecipient('0x1234').ok).toBe(false)
    expect(validateRecipient(`${ADDRESS}00`).ok).toBe(false)
    expect(validateRecipient('0xZZ997970C51812dc3A010C7d01b50e0d17dc79C8').ok).toBe(false)
  })

  it('rejects a bad checksum', () => {
    const bad = ADDRESS.replace('C8', 'c8').replace('dc3A', 'DC3a')
    const result = validateRecipient(bad)
    expect(result.ok).toBe(false)
  })

  it('rejects the zero address and the USDC contract', () => {
    expect(validateRecipient('0x0000000000000000000000000000000000000000').ok).toBe(false)
    expect(validateRecipient(USDC.address).ok).toBe(false)
  })
})

describe('validateAmount', () => {
  it('parses plain decimals into 6-decimal raw units', () => {
    expect(validateAmount('1')).toEqual({ ok: true, value: { raw: 1_000_000n, canonical: '1' } })
    expect(validateAmount('12.5')).toEqual({ ok: true, value: { raw: 12_500_000n, canonical: '12.5' } })
    expect(validateAmount('0.000001')).toEqual({ ok: true, value: { raw: 1n, canonical: '0.000001' } })
    expect(validateAmount('.5')).toEqual({ ok: true, value: { raw: 500_000n, canonical: '0.5' } })
    expect(validateAmount('007.10')).toEqual({ ok: true, value: { raw: 7_100_000n, canonical: '7.1' } })
  })

  it('rejects zero, empty and negative values', () => {
    expect(validateAmount('').ok).toBe(false)
    expect(validateAmount('0').ok).toBe(false)
    expect(validateAmount('0.000000').ok).toBe(false)
    expect(validateAmount('-5').ok).toBe(false)
  })

  it('rejects more than 6 decimal places', () => {
    const result = validateAmount('1.0000001')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('6 decimal')
  })

  it('rejects invalid characters and malformed numbers', () => {
    for (const input of ['abc', '1e3', '0x10', '1,5', '1.2.3', '.', '5 5', '+5', 'NaN', 'Infinity']) {
      expect(validateAmount(input).ok, input).toBe(false)
    }
  })

  it('rejects absurdly large amounts', () => {
    expect(validateAmount('1000000001').ok).toBe(false)
    expect(validateAmount('1000000000').ok).toBe(true)
  })

  it('keeps ERC-20 decimals at 6, never the 18-decimal gas view', () => {
    expect(USDC.decimals).toBe(6)
    const result = validateAmount('1')
    expect(result.ok && result.value.raw).toBe(10n ** 6n)
  })
})

describe('text fields', () => {
  it('strips control and invisible characters', () => {
    expect(normalizeText('  Lunch\n\tsplit\u202E  \u200Bnow ')).toBe('Lunch split now')
  })

  it('limits description length', () => {
    expect(validateNote('a'.repeat(MAX_NOTE_LENGTH)).ok).toBe(true)
    expect(validateNote('a'.repeat(MAX_NOTE_LENGTH + 1)).ok).toBe(false)
  })

  it('validates reference labels', () => {
    expect(validateRef('')).toEqual({ ok: true, value: '' })
    expect(validateRef('INV-2026/001')).toEqual({ ok: true, value: 'INV-2026/001' })
    expect(validateRef('<script>').ok).toBe(false)
    expect(validateRef('x'.repeat(MAX_REF_LENGTH + 1)).ok).toBe(false)
  })
})
