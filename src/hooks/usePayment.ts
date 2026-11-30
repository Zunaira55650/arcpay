import { useCallback, useEffect, useReducer, useRef } from 'react'
import { erc20Abi, type Address, type Hex } from 'viem'
import { useAccount, useConfig, useWriteContract } from 'wagmi'
import { getAccount, getPublicClient, readContract, waitForTransactionReceipt } from 'wagmi/actions'
import { ARC_CHAIN_ID, USDC } from '@/lib/network'
import {
  canStartPayment,
  initialPaymentState,
  isBusy,
  paymentReducer,
  type PaymentState,
} from '@/lib/paymentMachine'
import type { PaymentRequest } from '@/lib/paymentRequest'
import { checkFunds, evaluateReceipt } from '@/lib/receipt'
import { transferParams, transferRequest } from '@/lib/transfer'
import { classifyTxError, classifyWaitError, FAILURES } from '@/lib/txErrors'

const RECEIPT_TIMEOUT_MS = 90_000

interface FeeClient {
  estimateFeesPerGas: () => Promise<{ maxFeePerGas: bigint }>
  getGasPrice: () => Promise<bigint>
}

/** Worst-case price per gas unit. Falls back to the legacy gas price if EIP-1559 estimation is unavailable. */
async function maxFeePerGas(client: FeeClient): Promise<bigint> {
  try {
    return (await client.estimateFeesPerGas()).maxFeePerGas
  } catch {
    return client.getGasPrice()
  }
}

export interface UsePayment {
  state: PaymentState
  busy: boolean
  /** Starts a payment. Always ends in an explicit wallet prompt; never auto-submits. */
  pay: () => Promise<void>
  /** Re-polls the receipt of an already submitted transaction. Never sends a second payment. */
  recheck: () => Promise<void>
  reset: () => void
}

export function usePayment(request: PaymentRequest, onSettled?: () => void): UsePayment {
  const config = useConfig()
  const { address } = useAccount()
  const { writeContractAsync } = useWriteContract()
  const [state, dispatch] = useReducer(paymentReducer, initialPaymentState)

  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  const inFlight = useRef(false)
  const senderRef = useRef<Address | undefined>(undefined)

  /** Waits for the receipt and only confirms when the exact USDC transfer is proven by it. */
  const settle = useCallback(
    async (hash: Hex, sender: Address) => {
      try {
        const receipt = await waitForTransactionReceipt(config, {
          hash,
          chainId: ARC_CHAIN_ID,
          timeout: RECEIPT_TIMEOUT_MS,
        })
        const verdict = evaluateReceipt(receipt, {
          sender,
          recipient: request.recipient,
          amountRaw: request.amountRaw,
        })
        if (verdict.status === 'confirmed') {
          // A sped-up transaction resolves with the replacement receipt, so use its own hash.
          dispatch({ type: 'confirmed', hash: receipt.transactionHash, blockNumber: verdict.blockNumber })
        } else if (verdict.status === 'reverted') {
          dispatch({ type: 'failed', failure: FAILURES.reverted, hash })
        } else {
          dispatch({ type: 'failed', failure: FAILURES.unverified, hash: receipt.transactionHash })
        }
      } catch (error) {
        dispatch({ type: 'failed', failure: classifyWaitError(error), hash })
      } finally {
        onSettled?.()
      }
    },
    [config, request.amountRaw, request.recipient, onSettled],
  )

  /** Runs every pre-flight check, then asks the wallet. Returns the hash, or null after dispatching a failure. */
  const submit = useCallback(async (): Promise<{ hash: Hex; sender: Address } | null> => {
    try {
      // Re-read the live wallet state: what the UI showed a moment ago may have changed.
      const account = getAccount(config)
      const sender = account.address
      if (!sender || account.chainId !== ARC_CHAIN_ID) {
        dispatch({ type: 'failed', failure: FAILURES['wrong-network'] })
        return null
      }
      const client = getPublicClient(config, { chainId: ARC_CHAIN_ID })
      if (!client) {
        dispatch({ type: 'failed', failure: FAILURES.network })
        return null
      }

      const [balanceRaw, nativeBalanceRaw] = await Promise.all([
        readContract(config, {
          address: USDC.address,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [sender],
          chainId: ARC_CHAIN_ID,
        }),
        client.getBalance({ address: sender }),
      ])
      if (balanceRaw < request.amountRaw) {
        dispatch({ type: 'failed', failure: FAILURES['insufficient-usdc'] })
        return null
      }

      const [gas, feePerGas] = await Promise.all([
        client.estimateContractGas({ ...transferParams(request), account: sender }),
        maxFeePerGas(client),
      ])
      const funds = checkFunds({
        balanceRaw,
        amountRaw: request.amountRaw,
        nativeBalanceRaw,
        feeRaw: gas * feePerGas,
      })
      if (!funds.ok) {
        dispatch({ type: 'failed', failure: FAILURES[funds.reason] })
        return null
      }

      dispatch({ type: 'prompt' })
      const hash = await writeContractAsync(transferRequest(request))
      return { hash, sender }
    } catch (error) {
      dispatch({ type: 'failed', failure: classifyTxError(error) })
      return null
    }
  }, [config, request, writeContractAsync])

  const pay = useCallback(async () => {
    if (inFlight.current || !canStartPayment(stateRef.current) || !address) return
    inFlight.current = true
    try {
      dispatch({ type: 'start' })
      const sent = await submit()
      if (!sent) return
      senderRef.current = sent.sender
      dispatch({ type: 'submitted', hash: sent.hash })
      await settle(sent.hash, sent.sender)
    } finally {
      inFlight.current = false
    }
  }, [address, submit, settle])

  const recheck = useCallback(async () => {
    const current = stateRef.current
    const sender = senderRef.current
    if (inFlight.current || !sender || current.phase !== 'failed' || current.failure.kind !== 'unconfirmed' || !current.hash) {
      return
    }
    inFlight.current = true
    dispatch({ type: 'recheck' })
    try {
      await settle(current.hash, sender)
    } finally {
      inFlight.current = false
    }
  }, [settle])

  const reset = useCallback(() => dispatch({ type: 'reset' }), [])

  return { state, busy: isBusy(state), pay, recheck, reset }
}
