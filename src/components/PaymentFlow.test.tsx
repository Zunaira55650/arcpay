// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { encodeAbiParameters, pad, toEventSelector, type Address, type Hex } from 'viem'

const SENDER = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
const GAS_UNIT = 10n ** 12n

// All wallet and RPC access is mocked: these tests never touch a network or send a transaction.
interface Mocks {
  account: {
    address: string | undefined
    isConnected: boolean
    isConnecting: boolean
    isReconnecting: boolean
    chainId: number | undefined
  }
  hookBalance: bigint | undefined
  writeContractAsync: Mock
  waitForReceipt: Mock
  readContract: Mock
  getBalance: Mock
  estimateGas: Mock
  estimateFees: Mock
  getAccount: Mock
}

const m = vi.hoisted(
  (): Mocks => ({
    account: {
      address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      isConnected: true,
      isConnecting: false,
      isReconnecting: false,
      chainId: 5042002,
    },
    hookBalance: 10_000_000n,
    writeContractAsync: vi.fn(),
    waitForReceipt: vi.fn(),
    readContract: vi.fn(),
    getBalance: vi.fn(),
    estimateGas: vi.fn(),
    estimateFees: vi.fn(),
    getAccount: vi.fn(),
  }),
)

vi.mock('wagmi', () => ({
  useAccount: () => m.account,
  useConfig: () => ({}),
  useWriteContract: () => ({ writeContractAsync: m.writeContractAsync }),
  useConnect: () => ({
    connectors: [{ id: 'io.metamask', name: 'MetaMask', type: 'injected' }],
    connectAsync: vi.fn(),
    isPending: false,
  }),
  useDisconnect: () => ({ disconnect: vi.fn() }),
  useSwitchChain: () => ({ switchChainAsync: vi.fn(), isPending: false }),
  useReadContract: () => ({ data: m.hookBalance, isLoading: false, isError: false, refetch: vi.fn() }),
}))

vi.mock('wagmi/actions', () => ({
  getAccount: () => m.getAccount() as { address?: string; chainId?: number },
  getPublicClient: () => ({
    getBalance: m.getBalance,
    estimateContractGas: m.estimateGas,
    estimateFeesPerGas: m.estimateFees,
    getGasPrice: () => Promise.resolve(1_000_000_000n),
  }),
  readContract: m.readContract,
  waitForTransactionReceipt: m.waitForReceipt,
}))

import { PaymentFlow } from '@/components/PaymentFlow'
import { USDC } from '@/lib/network'
import { createPaymentRequest } from '@/lib/paymentRequest'
import { transferRequest } from '@/lib/transfer'

const RECIPIENT: Address = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
const OTHER: Address = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'
const HASH: Hex = `0x${'ab'.repeat(32)}`
const TRANSFER_TOPIC = toEventSelector('Transfer(address,address,uint256)')

const created = createPaymentRequest({ recipient: RECIPIENT, amount: '2.5', note: 'Lunch' })
if (!created.ok) throw new Error('fixture invalid')
const request = created.request

function receipt(opts: { status?: 'success' | 'reverted'; value?: bigint; to?: Address } = {}) {
  const { status = 'success', value = request.amountRaw, to = RECIPIENT } = opts
  return {
    status,
    blockNumber: 42n,
    transactionHash: HASH,
    to: USDC.address,
    from: SENDER as Address,
    logs:
      status === 'success'
        ? [
            {
              address: USDC.address,
              topics: [TRANSFER_TOPIC, pad(SENDER as Address), pad(to)] as [Hex, Hex, Hex],
              data: encodeAbiParameters([{ type: 'uint256' }], [value]),
              blockHash: HASH,
              blockNumber: 42n,
              logIndex: 0,
              transactionHash: HASH,
              transactionIndex: 0,
              removed: false,
            },
          ]
        : [],
  }
}

let root: Root | undefined
let host: HTMLDivElement | undefined

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
})

beforeEach(() => {
  m.account = { address: SENDER, isConnected: true, isConnecting: false, isReconnecting: false, chainId: 5042002 }
  m.hookBalance = 10_000_000n
  m.writeContractAsync.mockReset().mockResolvedValue(HASH)
  m.waitForReceipt.mockReset().mockResolvedValue(receipt())
  m.readContract.mockReset().mockResolvedValue(10_000_000n)
  m.getBalance.mockReset().mockResolvedValue(10_000_000n * GAS_UNIT)
  m.estimateGas.mockReset().mockResolvedValue(50_000n)
  m.estimateFees.mockReset().mockResolvedValue({ maxFeePerGas: 1_000_000_000n })
  m.getAccount.mockReset().mockImplementation(() => ({ address: m.account.address, chainId: m.account.chainId }))
})

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
})

const tick = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 15))))

async function mount(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => {
    root?.render(<PaymentFlow request={request} />)
    await Promise.resolve()
  })
  return host
}

const button = (view: HTMLElement, text: string) =>
  Array.from(view.querySelectorAll('button')).find((b) => b.textContent?.includes(text))

async function click(element: HTMLElement | null | undefined) {
  await act(async () => {
    element?.click()
    await Promise.resolve()
  })
}

async function confirmAndPay(view: HTMLElement) {
  await click(view.querySelector<HTMLInputElement>('input[type="checkbox"]'))
  await click(button(view, 'Confirm & Pay') ?? button(view, 'Try again'))
  await tick()
}

const explorerLinks = (view: HTMLElement) =>
  Array.from(view.querySelectorAll('a')).filter((a) => a.getAttribute('href')?.includes('/tx/'))

describe('PaymentFlow wallet gates', () => {
  it('asks to connect when no wallet account is connected', async () => {
    m.account = { ...m.account, address: undefined, isConnected: false }
    const view = await mount()
    expect(view.textContent).toContain('Connect MetaMask')
    expect(button(view, 'Confirm & Pay')).toBeUndefined()
  })

  it('blocks payment on the wrong network and offers a switch', async () => {
    m.account = { ...m.account, chainId: 1 }
    const view = await mount()
    expect(view.textContent).toContain('Switch to Arc Testnet')
    expect(button(view, 'Confirm & Pay')).toBeUndefined()
  })

  it('shows the full recipient and requires an explicit confirmation before paying', async () => {
    const view = await mount()
    expect(view.textContent).toContain(RECIPIENT)
    const pay = button(view, 'Confirm & Pay')
    expect(pay?.disabled).toBe(true)
    await click(pay)
    expect(m.writeContractAsync).not.toHaveBeenCalled()
  })

  it('disables payment when the live balance is below the amount', async () => {
    m.hookBalance = 1_000_000n
    const view = await mount()
    expect(view.textContent).toContain('Your balance is 1.00 USDC')
    expect(button(view, 'Confirm & Pay')?.disabled).toBe(true)
  })
})

describe('PaymentFlow transactions (mocked)', () => {
  it('submits the exact transfer and shows success only after a verified receipt', async () => {
    const view = await mount()
    await confirmAndPay(view)

    expect(m.writeContractAsync).toHaveBeenCalledTimes(1)
    expect(m.writeContractAsync).toHaveBeenCalledWith(transferRequest(request))
    expect(m.estimateGas).toHaveBeenCalledWith(expect.objectContaining({ address: USDC.address, args: [RECIPIENT, request.amountRaw] }))
    expect(view.textContent).toContain('Payment completed')
    expect(view.textContent).toContain('USDC transfer verified on-chain')
    expect(explorerLinks(view)[0]?.getAttribute('href')).toContain(HASH)
  })

  it('stays pending, never succeeds, and ignores a second click while awaiting the receipt', async () => {
    m.waitForReceipt.mockReturnValue(new Promise(() => undefined))
    const view = await mount()
    await confirmAndPay(view)

    expect(view.textContent).toContain('Waiting for on-chain confirmation')
    expect(view.textContent).not.toContain('Payment completed')
    expect(explorerLinks(view)).toHaveLength(1)
    expect(button(view, 'Confirm & Pay')).toBeUndefined()
    expect(m.writeContractAsync).toHaveBeenCalledTimes(1)
  })

  it('shows no explorer link before a hash exists', async () => {
    m.writeContractAsync.mockReturnValue(new Promise(() => undefined))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Awaiting wallet confirmation')
    expect(explorerLinks(view)).toHaveLength(0)
  })

  it('treats a rejected wallet request as a safe cancellation', async () => {
    m.writeContractAsync.mockRejectedValue(Object.assign(new Error('User rejected the request.'), { code: 4001 }))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Payment cancelled')
    expect(view.textContent).not.toContain('Payment completed')
    expect(explorerLinks(view)).toHaveLength(0)
    expect(button(view, 'Try again')).toBeDefined()
  })

  it('reports a reverted transaction as failed', async () => {
    m.waitForReceipt.mockResolvedValue(receipt({ status: 'reverted' }))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Transaction failed')
    expect(view.textContent).not.toContain('Payment completed')
    expect(explorerLinks(view)).toHaveLength(1)
  })

  it.each([
    ['a different amount', () => receipt({ value: 1n })],
    ['a different recipient', () => receipt({ to: OTHER })],
  ])('refuses to mark a mined transaction as paid when it transferred %s', async (_name, build) => {
    m.waitForReceipt.mockResolvedValue(build())
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Payment could not be verified')
    expect(view.textContent).not.toContain('Payment completed')
    expect(button(view, 'Confirm & Pay')).toBeUndefined()
  })

  it('offers a status re-check, not a second payment, when the receipt cannot be fetched', async () => {
    m.waitForReceipt.mockRejectedValueOnce(Object.assign(new Error('timed out'), { name: 'WaitForTransactionReceiptTimeoutError' }))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Confirmation not received yet')
    expect(button(view, 'Confirm & Pay')).toBeUndefined()
    expect(button(view, 'Try again')).toBeUndefined()

    await click(button(view, 'Check status again'))
    await tick()
    expect(m.writeContractAsync).toHaveBeenCalledTimes(1)
    expect(view.textContent).toContain('Payment completed')
  })

  it('reports a replaced or cancelled transaction and allows a safe retry', async () => {
    m.waitForReceipt.mockRejectedValue(Object.assign(new Error('Transaction was cancelled.'), { name: 'TransactionReplacedError' }))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Transaction replaced or cancelled')
    expect(button(view, 'Try again')).toBeDefined()
  })

  it('stops before the wallet prompt on insufficient USDC', async () => {
    m.readContract.mockResolvedValue(1_000_000n)
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Insufficient USDC balance')
    expect(m.writeContractAsync).not.toHaveBeenCalled()
  })

  it('stops before the wallet prompt when nothing is left for the network fee', async () => {
    m.readContract.mockResolvedValue(request.amountRaw)
    m.getBalance.mockResolvedValue(request.amountRaw * GAS_UNIT)
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Not enough USDC for network fees')
    expect(m.writeContractAsync).not.toHaveBeenCalled()
  })

  it('re-checks the live network at submit time and refuses on the wrong chain', async () => {
    const view = await mount()
    m.getAccount.mockImplementation(() => ({ address: SENDER, chainId: 1 }))
    await confirmAndPay(view)
    expect(view.textContent).toContain('Wrong network')
    expect(m.writeContractAsync).not.toHaveBeenCalled()
  })

  it('reports RPC failures without sending anything', async () => {
    m.estimateGas.mockRejectedValue(Object.assign(new Error('HTTP request failed.'), { name: 'HttpRequestError' }))
    const view = await mount()
    await confirmAndPay(view)
    expect(view.textContent).toContain('Network problem')
    expect(m.writeContractAsync).not.toHaveBeenCalled()
  })
})
