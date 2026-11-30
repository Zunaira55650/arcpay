import type { Address } from 'viem'
import { ARC_CHAIN_ID } from '@/lib/network'
import { validateAmount, validateNote, validateRecipient, validateRef } from '@/lib/validation'

/** Upper bound for a query string. Real requests are far smaller, so anything longer is rejected. */
export const MAX_SEARCH_LENGTH = 2048

/** Route that renders a payment request. */
export const PAY_PATH = '/pay'

export const PARAM = {
  chain: 'chain',
  recipient: 'to',
  amount: 'amount',
  note: 'note',
  ref: 'ref',
} as const

export interface PaymentRequest {
  recipient: Address
  /** Canonical decimal amount, e.g. "12.5". */
  amount: string
  /** Amount in 6-decimal USDC smallest units. */
  amountRaw: bigint
  note: string
  ref: string
  chainId: number
}

export interface PaymentRequestInput {
  recipient: string
  amount: string
  note?: string
  ref?: string
}

export type RequestField = 'recipient' | 'amount' | 'note' | 'ref'
export type RequestErrors = Partial<Record<RequestField, string>>

export type CreateResult =
  | { ok: true; request: PaymentRequest }
  | { ok: false; errors: RequestErrors }

export function createPaymentRequest(input: PaymentRequestInput): CreateResult {
  const errors: RequestErrors = {}
  const recipient = validateRecipient(input.recipient)
  const amount = validateAmount(input.amount)
  const note = validateNote(input.note ?? '')
  const ref = validateRef(input.ref ?? '')

  if (!recipient.ok) errors.recipient = recipient.error
  if (!amount.ok) errors.amount = amount.error
  if (!note.ok) errors.note = note.error
  if (!ref.ok) errors.ref = ref.error

  if (!recipient.ok || !amount.ok || !note.ok || !ref.ok) return { ok: false, errors }

  return {
    ok: true,
    request: {
      recipient: recipient.value,
      amount: amount.value.canonical,
      amountRaw: amount.value.raw,
      note: note.value,
      ref: ref.value,
      chainId: ARC_CHAIN_ID,
    },
  }
}

/** Canonical query string. Parameter order is fixed so Copy, Share and QR are identical. */
export function buildPaymentQuery(request: PaymentRequest): string {
  const params = new URLSearchParams()
  params.set(PARAM.chain, String(request.chainId))
  params.set(PARAM.recipient, request.recipient)
  params.set(PARAM.amount, request.amount)
  if (request.note) params.set(PARAM.note, request.note)
  if (request.ref) params.set(PARAM.ref, request.ref)
  return params.toString()
}

export function buildPaymentPath(request: PaymentRequest): string {
  return `${PAY_PATH}?${buildPaymentQuery(request)}`
}

/** Absolute payment URL for a given share base (origin plus any base path). */
export function buildPaymentUrl(base: string, request: PaymentRequest): string {
  return `${base.replace(/\/+$/, '')}${buildPaymentPath(request)}`
}

export function isLocalBase(base: string): boolean {
  try {
    const { hostname } = new URL(base)
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname.endsWith('.localhost')
  } catch {
    return false
  }
}

export type ParseResult =
  | { ok: true; request: PaymentRequest }
  | { ok: false; errors: string[] }

/** Parses and fully validates a `?chain=…&to=…&amount=…` query string. Never invents defaults. */
export function parsePaymentSearch(search: string): ParseResult {
  if (search.length > MAX_SEARCH_LENGTH) return { ok: false, errors: ['This link is too long to be a valid payment request.'] }
  const params = new URLSearchParams(search)
  const errors: string[] = []

  for (const name of Object.values(PARAM)) {
    if (params.getAll(name).length > 1) errors.push(`The "${name}" parameter appears more than once.`)
  }

  const chain = params.get(PARAM.chain)
  if (chain === null || chain.trim() === '') {
    errors.push('The network is missing. ArcPay requests must name Arc Testnet.')
  } else if (chain !== String(ARC_CHAIN_ID)) {
    errors.push('This request targets a different network. ArcPay only supports Arc Testnet.')
  }

  const recipient = params.get(PARAM.recipient)
  const amount = params.get(PARAM.amount)
  if (recipient === null || recipient.trim() === '') errors.push('The recipient address is missing.')
  if (amount === null || amount.trim() === '') errors.push('The payment amount is missing.')
  if (errors.length > 0 || recipient === null || amount === null) return { ok: false, errors }

  const result = createPaymentRequest({
    recipient,
    amount,
    note: params.get(PARAM.note) ?? '',
    ref: params.get(PARAM.ref) ?? '',
  })
  if (!result.ok) {
    const labels: Record<RequestField, string> = {
      recipient: 'Recipient',
      amount: 'Amount',
      note: 'Description',
      ref: 'Reference',
    }
    for (const field of Object.keys(result.errors) as RequestField[]) {
      errors.push(`${labels[field]}: ${result.errors[field]}`)
    }
    return { ok: false, errors }
  }
  return errors.length > 0 ? { ok: false, errors } : result
}
