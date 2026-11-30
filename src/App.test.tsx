// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import App from '@/App'
import { config } from '@/config'
import { ARC_CHAIN_ID } from '@/lib/network'
import { buildPaymentPath, createPaymentRequest } from '@/lib/paymentRequest'

const RECIPIENT = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'

let root: Root | undefined
let host: HTMLDivElement | undefined

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  window.scrollTo = () => undefined
})

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  window.history.replaceState(null, '', '/')
})

async function renderAt(url: string): Promise<HTMLElement> {
  window.history.replaceState(null, '', url)
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  await act(async () => {
    root?.render(
      <WagmiProvider config={config}>
        <QueryClientProvider client={client}>
          <App />
        </QueryClientProvider>
      </WagmiProvider>,
    )
    await Promise.resolve()
  })
  return host
}

function typeInto(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(element, value)
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('routes', () => {
  it('renders the home page with the generator and wallet button', async () => {
    const view = await renderAt('/')
    expect(view.textContent).toContain('Ask for USDC with a link.')
    expect(view.textContent).toContain('Generate Payment Request')
    expect(view.textContent).toContain('Connect')
    expect(document.title).toContain('ArcPay')
    expect(view.textContent).not.toContain('Arc Studio')
    expect(view.querySelector('a[href*="studio.arc.io"]')).toBeNull()
  })

  it('renders the create page', async () => {
    const view = await renderAt('/create')
    expect(view.textContent).toContain('New payment request')
    expect(view.textContent).not.toContain('Arc Studio')
    expect(view.querySelector('a[href*="studio.arc.io"]')).toBeNull()
  })

  it('renders a valid payment request with the exact details', async () => {
    const view = await renderAt(
      `/pay?chain=${ARC_CHAIN_ID}&to=${RECIPIENT}&amount=12.5&note=${encodeURIComponent('Dinner & drinks')}`,
    )
    expect(view.textContent).toContain('12.50')
    expect(view.textContent).toContain(RECIPIENT)
    expect(view.textContent).toContain('Dinner & drinks')
    expect(view.textContent).toContain('Arc Testnet')
    expect(view.textContent).toContain('No browser wallet was detected')
    expect(view.textContent).not.toContain('Payment completed')
    expect(view.textContent).not.toContain('Arc Studio')
    expect(view.querySelector('a[href*="studio.arc.io"]')).toBeNull()
  })

  it('shows an invalid-request screen instead of inventing a payment', async () => {
    for (const url of ['/pay', '/pay?to=0x123&amount=5', `/pay?to=${RECIPIENT}&amount=0`, `/pay?chain=1&to=${RECIPIENT}&amount=5`]) {
      const view = await renderAt(url)
      expect(view.textContent, url).toContain('Invalid payment request')
      expect(view.textContent, url).not.toContain('Confirm & Pay')
      act(() => root?.unmount())
      host?.remove()
    }
  })

  it('renders a not-found page for unknown routes', async () => {
    const view = await renderAt('/nope')
    expect(view.textContent).toContain('Page not found')
  })
})

describe('create flow', () => {
  it('shows inline validation errors and generates nothing for an empty form', async () => {
    const view = await renderAt('/create')
    const form = view.querySelector('form')
    await act(async () => {
      form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await Promise.resolve()
    })
    expect(view.textContent).toContain('Enter a recipient wallet address.')
    expect(view.textContent).toContain('Enter an amount in USDC.')
    expect(view.querySelector('#payment-url')).toBeNull()
    expect(view.querySelector('svg[aria-label="QR code for this payment request"]')).toBeNull()
  })

  it('generates one canonical link shared by the field, QR code and open button', async () => {
    const view = await renderAt('/create')
    const input = (id: string) => view.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)
    await act(async () => {
      typeInto(input('recipient')!, RECIPIENT.toLowerCase())
      typeInto(input('amount')!, '7.250')
      typeInto(input('note')!, 'Lunch')
      await Promise.resolve()
    })
    await act(async () => {
      view.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await Promise.resolve()
    })

    const created = createPaymentRequest({ recipient: RECIPIENT, amount: '7.25', note: 'Lunch' })
    if (!created.ok) throw new Error('fixture invalid')
    const path = buildPaymentPath(created.request)

    const link = view.querySelector<HTMLTextAreaElement>('#payment-url')
    expect(link?.value).toBe(`${window.location.origin}${path}`)
    expect(view.querySelector('svg[aria-label="QR code for this payment request"]')).not.toBeNull()
    const open = Array.from(view.querySelectorAll('a')).find((a) => a.textContent?.includes('Open Payment Page'))
    expect(open?.getAttribute('href')).toBe(path)
    expect(view.textContent).toContain('Request generated')
  })
})
