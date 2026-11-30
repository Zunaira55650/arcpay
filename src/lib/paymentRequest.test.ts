import { describe, expect, it } from 'vitest'
import { ARC_CHAIN_ID } from '@/lib/network'
import {
  buildPaymentPath,
  buildPaymentQuery,
  buildPaymentUrl,
  createPaymentRequest,
  isLocalBase,
  parsePaymentSearch,
  type PaymentRequest,
} from '@/lib/paymentRequest'

const ADDRESS = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'

function make(overrides: Partial<{ recipient: string; amount: string; note: string; ref: string }> = {}): PaymentRequest {
  const result = createPaymentRequest({ recipient: ADDRESS, amount: '12.5', note: 'Dinner & drinks', ref: 'INV-1', ...overrides })
  if (!result.ok) throw new Error('fixture invalid')
  return result.request
}

describe('createPaymentRequest', () => {
  it('builds a canonical request', () => {
    const request = make({ recipient: ADDRESS.toLowerCase(), amount: '12.50' })
    expect(request.recipient).toBe(ADDRESS)
    expect(request.amount).toBe('12.5')
    expect(request.amountRaw).toBe(12_500_000n)
    expect(request.chainId).toBe(ARC_CHAIN_ID)
  })

  it('reports every invalid field', () => {
    const result = createPaymentRequest({ recipient: 'nope', amount: '0', note: 'x'.repeat(500), ref: '<>' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['amount', 'note', 'recipient', 'ref'])
  })
})

describe('payment URLs', () => {
  it('produces one canonical URL for copy, share and QR', () => {
    const request = make()
    const base = 'https://arcpay.example.app'
    const url = buildPaymentUrl(base, request)
    expect(url).toBe(buildPaymentUrl(`${base}/`, request))
    expect(url.startsWith(`${base}/pay?`)).toBe(true)
    expect(url).toBe(`${base}${buildPaymentPath(request)}`)
  })

  it('round-trips through parsePaymentSearch', () => {
    const request = make({ note: 'Café ☕ & friends = 100%', ref: 'A/B #1' })
    const search = `?${buildPaymentQuery(request)}`
    const parsed = parsePaymentSearch(search)
    expect(parsed).toEqual({ ok: true, request })
  })

  it('omits empty optional fields', () => {
    const query = buildPaymentQuery(make({ note: '', ref: '' }))
    expect(query).not.toContain('note=')
    expect(query).not.toContain('ref=')
  })

  it('flags localhost bases', () => {
    expect(isLocalBase('http://localhost:5173')).toBe(true)
    expect(isLocalBase('http://127.0.0.1:3000')).toBe(true)
    expect(isLocalBase('https://arcpay.vercel.app')).toBe(false)
  })
})

describe('parsePaymentSearch', () => {
  const valid = `chain=${ARC_CHAIN_ID}&to=${ADDRESS}&amount=5`

  it('accepts a minimal valid request', () => {
    const parsed = parsePaymentSearch(`?${valid}`)
    expect(parsed.ok).toBe(true)
  })

  it('requires the chain parameter', () => {
    expect(parsePaymentSearch(`?to=${ADDRESS}&amount=5`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=&to=${ADDRESS}&amount=5`).ok).toBe(false)
  })

  it('rejects absurdly long query strings', () => {
    expect(parsePaymentSearch(`?${valid}&x=${'a'.repeat(3000)}`).ok).toBe(false)
  })

  it('ignores unrelated tracking parameters but never uses them', () => {
    const parsed = parsePaymentSearch(`?${valid}&utm_source=chat`)
    expect(parsed.ok).toBe(true)
  })

  it('rejects zero, malformed and wrong-checksum recipients', () => {
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=0x0000000000000000000000000000000000000000&amount=1`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=0x3600000000000000000000000000000000000000&amount=1`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS.slice(0, 40)}&amount=1`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS.replace('C8', 'c8').replace('dc3A', 'DC3a')}&amount=1`).ok).toBe(false)
  })

  it('rejects empty and missing fields instead of inventing defaults', () => {
    expect(parsePaymentSearch('')).toMatchObject({ ok: false })
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&amount=5`)).toMatchObject({ ok: false })
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS}`)).toMatchObject({ ok: false })
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=&amount=`)).toMatchObject({ ok: false })
  })

  it('rejects bad recipients, amounts and chains', () => {
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=0x123&amount=5`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS}&amount=-1`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS}&amount=1.1234567`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=${ADDRESS}&amount=abc`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=5042&to=${ADDRESS}&amount=5`).ok).toBe(false)
    expect(parsePaymentSearch(`?chain=1&to=${ADDRESS}&amount=5`).ok).toBe(false)
  })

  it('rejects duplicated parameters', () => {
    expect(parsePaymentSearch(`?${valid}&amount=9999`).ok).toBe(false)
    expect(parsePaymentSearch(`?${valid}&to=${ADDRESS}`).ok).toBe(false)
  })

  it('rejects an over-long description', () => {
    expect(parsePaymentSearch(`?${valid}&note=${'a'.repeat(300)}`).ok).toBe(false)
  })

  it('returns readable errors', () => {
    const parsed = parsePaymentSearch(`?chain=${ARC_CHAIN_ID}&to=zzz&amount=0`)
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) {
      expect(parsed.errors.length).toBeGreaterThanOrEqual(2)
      expect(parsed.errors.every((message) => message.length > 5)).toBe(true)
    }
  })
})
