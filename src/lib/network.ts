/**
 * Central Arc Testnet configuration. Every chain, token and explorer value in
 * ArcPay is read from here so nothing is duplicated across components.
 *
 * Values come from Arc Studio's generated registry (`@/onchain-facts`).
 */

import { defineChain, type Address } from 'viem'
import {
  buildAddressExplorerUrl,
  buildTxExplorerUrl,
  getChainByScpBlockchain,
  getUsdc,
} from '@/onchain-facts'

const chainFact = getChainByScpBlockchain('ARC-TESTNET')
if (!chainFact) {
  throw new Error('Arc Testnet is missing from the onchain registry.')
}

const usdcFact = getUsdc(chainFact.chainId)
if (!usdcFact) {
  throw new Error('USDC is missing from the Arc Testnet registry entry.')
}

export const ARC_CHAIN_ID: number = chainFact.chainId
export const ARC_NETWORK_NAME: string = chainFact.name
export const ARC_RPC_URL: string = chainFact.rpcUrls[0]
export const ARC_EXPLORER_URL: string = chainFact.explorerBase

/** USDC as the gas token (18 decimals) — only used for fee math, never for display. */
export const GAS_TOKEN_DECIMALS: number = chainFact.nativeCurrency.decimals

export const arcTestnet = defineChain({
  id: ARC_CHAIN_ID,
  name: ARC_NETWORK_NAME,
  nativeCurrency: {
    name: 'USDC',
    symbol: chainFact.nativeCurrency.symbol,
    decimals: GAS_TOKEN_DECIMALS,
  },
  rpcUrls: { default: { http: [ARC_RPC_URL] } },
  blockExplorers: { default: { name: 'Arc Explorer', url: ARC_EXPLORER_URL } },
  testnet: true,
})

/** Official USDC ERC-20 interface (6 decimals) on Arc Testnet. */
export const USDC = {
  address: usdcFact.address as Address,
  decimals: usdcFact.decimals,
  symbol: usdcFact.symbol,
} as const

export const FAUCET_URL = 'https://faucet.circle.com'

export const txUrl = (hash: string): string => buildTxExplorerUrl(ARC_CHAIN_ID, hash)
export const addressUrl = (address: string): string => buildAddressExplorerUrl(ARC_CHAIN_ID, address)
