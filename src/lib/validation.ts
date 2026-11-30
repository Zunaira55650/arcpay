import { getAddress, isAddress, zeroAddress, type Address } from 'viem'
import { AmountError, formatUsdc, parseUsdc } from '@/onchain-money'
import { USDC } from '@/lib/network'

export const MAX_NOTE_LENGTH = 140
export const MAX_REF_LENGTH = 32
/** Sanity ceiling for a single request: 1,000,000,000 USDC in 6-decimal units. */
export const MAX_AMOUNT_RAW = 1_000_000_000n * 10n ** 6n

export type FieldResult<T> = { ok: true; value: T } | { ok: false; error: string }

const HEX_ADDRESS = /^0x[0-9a-fA-F]{40}$/
const PLAIN_AMOUNT = /^(?:\d+\.?\d*|\.\d+)$/
const REF_PATTERN = /^[\p{L}\p{N} _.#:/-]+$/u

export function validateRecipient(input: string): FieldResult<Address> {
  const value = input.trim()
  if (value === '') return { ok: false, error: 'Enter a recipient wallet address.' }
  if (!HEX_ADDRESS.test(value)) {
    return { ok: false, error: 'Enter a valid EVM address: 0x followed by 40 hex characters.' }
  }
  if (!isAddress(value, { strict: true })) {
    return { ok: false, error: 'This address has an invalid checksum. Check for typos.' }
  }
  const address = getAddress(value)
  if (address === zeroAddress) {
    return { ok: false, error: 'The zero address cannot receive payments.' }
  }
  if (address.toLowerCase() === USDC.address.toLowerCase()) {
    return { ok: false, error: 'This is the USDC token contract. Funds sent there would be lost.' }
  }
  return { ok: true, value: address }
}

export interface ValidAmount {
  /** Smallest units (6 decimals) used for the ERC-20 transfer. */
  raw: bigint
  /** Canonical decimal string, e.g. "12.5". */
  canonical: string
}

export function validateAmount(input: string): FieldResult<ValidAmount> {
  const value = input.trim()
  if (value === '') return { ok: false, error: 'Enter an amount in USDC.' }
  if (!/^[\d.]+$/.test(value) || !PLAIN_AMOUNT.test(value)) {
    return { ok: false, error: 'Use digits and a single decimal point only.' }
  }
  const fraction = value.split('.')[1] ?? ''
  if (fraction.length > USDC.decimals) {
    return { ok: false, error: `USDC supports at most ${USDC.decimals} decimal places.` }
  }
  let raw: bigint
  try {
    raw = parseUsdc(value)
  } catch (error) {
    if (error instanceof AmountError) return { ok: false, error: 'Enter a valid USDC amount.' }
    throw error
  }
  if (raw <= 0n) return { ok: false, error: 'Amount must be greater than zero.' }
  if (raw > MAX_AMOUNT_RAW) return { ok: false, error: 'Amount is too large for a single request.' }
  return { ok: true, value: { raw, canonical: formatUsdc(raw) } }
}

/** Strips control, bidi and zero-width characters, collapses whitespace. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const lengthOf = (value: string): number => Array.from(value).length

export function validateNote(input: string): FieldResult<string> {
  const value = normalizeText(input)
  if (lengthOf(value) > MAX_NOTE_LENGTH) {
    return { ok: false, error: `Keep the description under ${MAX_NOTE_LENGTH} characters.` }
  }
  return { ok: true, value }
}

export function validateRef(input: string): FieldResult<string> {
  const value = normalizeText(input)
  if (value === '') return { ok: true, value }
  if (lengthOf(value) > MAX_REF_LENGTH) {
    return { ok: false, error: `Keep the reference under ${MAX_REF_LENGTH} characters.` }
  }
  if (!REF_PATTERN.test(value)) {
    return { ok: false, error: 'Use letters, numbers, spaces and - _ . # : / only.' }
  }
  return { ok: true, value }
}
