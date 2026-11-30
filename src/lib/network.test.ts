import { describe, expect, it } from 'vitest'
import { erc20Abi } from 'viem'
import { ARC_CHAIN_ID, ARC_RPC_URL, arcTestnet, USDC } from '@/lib/network'
import { transferParams, transferRequest } from '@/lib/transfer'

const RECIPIENT = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'

describe('Arc Testnet configuration', () => {
  it('matches the intended network and token', () => {
    expect(ARC_CHAIN_ID).toBe(5042002)
    expect(arcTestnet.id).toBe(5042002)
    expect(ARC_RPC_URL).toBe('https://rpc.testnet.arc.io')
    expect(arcTestnet.rpcUrls.default.http).toEqual(['https://rpc.testnet.arc.io'])
    expect(USDC.address).toBe('0x3600000000000000000000000000000000000000')
    expect(USDC.decimals).toBe(6)
    expect(arcTestnet.nativeCurrency.decimals).toBe(18)
  })
})

describe('transfer call', () => {
  it('only ever targets the configured USDC contract with the requested recipient and amount', () => {
    const call = transferRequest({ recipient: RECIPIENT, amountRaw: 12_500_000n })
    expect(call.address).toBe(USDC.address)
    expect(call.abi).toBe(erc20Abi)
    expect(call.functionName).toBe('transfer')
    expect(call.args).toEqual([RECIPIENT, 12_500_000n])
    expect(call.chainId).toBe(ARC_CHAIN_ID)
    expect(transferParams({ recipient: RECIPIENT, amountRaw: 1n }).args[1]).toBe(1n)
  })
})
