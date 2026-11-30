import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PaymentQr } from '@/components/PaymentQr'
import { buildPaymentUrl, createPaymentRequest } from '@/lib/paymentRequest'

const result = createPaymentRequest({
  recipient: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  amount: '4.2',
  note: 'Coffee',
})

describe('PaymentQr', () => {
  it('renders a local SVG QR code for a payment URL', () => {
    if (!result.ok) throw new Error('fixture invalid')
    const url = buildPaymentUrl('https://arcpay.example.app', result.request)
    const html = renderToStaticMarkup(<PaymentQr value={url} />)
    expect(html).toContain('<svg')
    expect(html).toContain('<path')
    expect(html).toContain('QR code for this payment request')
    expect(html).not.toContain('<img')
  })

  it('produces a different code for a different URL', () => {
    const a = renderToStaticMarkup(<PaymentQr value="https://arcpay.example.app/pay?amount=1" />)
    const b = renderToStaticMarkup(<PaymentQr value="https://arcpay.example.app/pay?amount=2" />)
    expect(a).not.toBe(b)
  })
})
