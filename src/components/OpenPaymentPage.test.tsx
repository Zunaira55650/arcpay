// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { RequestCard } from '@/components/RequestCard'
import { buildPaymentPath, createPaymentRequest, parsePaymentSearch } from '@/lib/paymentRequest'
import { useLocation } from '@/lib/router'

const created = createPaymentRequest({
  recipient: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
  amount: '12.5',
  note: 'Café ☕ & friends = 100%',
  ref: 'INV-7',
})
if (!created.ok) throw new Error('fixture invalid')
const request = created.request

/** Mimics the app shell: shows the parsed request for /pay, otherwise the generator card. */
function Harness() {
  const { pathname, search } = useLocation()
  if (pathname === '/pay') {
    const parsed = parsePaymentSearch(search)
    return (
      <output data-testid="pay">
        {parsed.ok ? JSON.stringify({ ...parsed.request, amountRaw: parsed.request.amountRaw.toString() }) : 'invalid'}
      </output>
    )
  }
  return (
    <RequestCard
      draft={{ recipient: null, amount: null, note: '', ref: '' }}
      generated={request}
      url={`https://arcpay.example.app${buildPaymentPath(request)}`}
      shareBase="https://arcpay.example.app"
      onReset={() => undefined}
    />
  )
}

let root: Root | undefined
let container: HTMLDivElement | undefined

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  window.history.replaceState(null, '', '/')
})

function mount() {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root?.render(<Harness />))
  return container
}

const findButton = (host: HTMLElement) =>
  Array.from(host.querySelectorAll('a')).find((a) => a.textContent?.includes('Open Payment Page'))

describe('Open Payment Page', () => {
  it('is an in-frame link, not a new-tab link', () => {
    const link = findButton(mount())
    expect(link).toBeDefined()
    expect(link?.getAttribute('target')).toBeNull()
    expect(link?.getAttribute('href')).toBe(buildPaymentPath(request))
    expect(link?.getAttribute('href')?.startsWith('/pay?')).toBe(true)
  })

  it('navigates internally and delivers the exact recipient, amount and description', () => {
    const host = mount()
    const opened: string[] = []
    window.open = ((url?: string | URL) => {
      opened.push(String(url))
      return null
    })

    act(() => {
      findButton(host)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    })

    expect(opened).toEqual([])
    expect(window.location.pathname).toBe('/pay')
    expect(window.location.search).toBe(`?${buildPaymentPath(request).split('?')[1]}`)

    const shown = JSON.parse(host.querySelector('[data-testid="pay"]')?.textContent ?? 'null') as Record<string, string>
    expect(shown.recipient).toBe(request.recipient)
    expect(shown.amount).toBe(request.amount)
    expect(shown.note).toBe(request.note)
    expect(shown.ref).toBe(request.ref)
  })

  it('leaves modified clicks to the browser', () => {
    const host = mount()
    act(() => {
      findButton(host)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }))
    })
    expect(window.location.pathname).toBe('/')
  })
})
