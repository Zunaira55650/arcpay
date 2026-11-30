/**
 * wagmi configuration. ArcPay is Arc Testnet only.
 */

import { http, createConfig, injected } from 'wagmi'
import { registerChain } from './tracing'
import { ARC_RPC_URL, arcTestnet } from './lib/network'

// Pre-register chain RPC URLs so trace events show correct chain names immediately
registerChain(arcTestnet.id, ARC_RPC_URL)

export const config = createConfig({
  chains: [arcTestnet],
  connectors: [injected()],
  transports: {
    [arcTestnet.id]: http(ARC_RPC_URL),
  },
  // No persisted wallet session: nothing about the wallet is written to browser storage.
  storage: null,
})
