export type TxFailureKind =
  | 'rejected'
  | 'insufficient-usdc'
  | 'insufficient-gas'
  | 'wrong-network'
  | 'reverted'
  | 'network'
  | 'unconfirmed'
  | 'replaced'
  | 'unverified'
  | 'unknown'

export interface TxFailure {
  kind: TxFailureKind
  title: string
  message: string
}

export const FAILURES: Record<TxFailureKind, TxFailure> = {
  rejected: {
    kind: 'rejected',
    title: 'Payment cancelled',
    message: 'You declined the request in your wallet. No funds were moved.',
  },
  'insufficient-usdc': {
    kind: 'insufficient-usdc',
    title: 'Insufficient USDC balance',
    message: 'Your wallet does not hold enough USDC for this payment.',
  },
  'insufficient-gas': {
    kind: 'insufficient-gas',
    title: 'Not enough USDC for network fees',
    message:
      'Arc pays network fees in USDC from the same balance. Keep a little extra USDC beyond the payment amount.',
  },
  'wrong-network': {
    kind: 'wrong-network',
    title: 'Wrong network',
    message: 'Switch your wallet to Arc Testnet and try again.',
  },
  reverted: {
    kind: 'reverted',
    title: 'Transaction failed',
    message: 'The transaction was rejected by the network and no USDC was transferred.',
  },
  network: {
    kind: 'network',
    title: 'Network problem',
    message: 'Could not reach the Arc Testnet RPC. Check your connection and try again.',
  },
  unconfirmed: {
    kind: 'unconfirmed',
    title: 'Confirmation not received yet',
    message:
      'The transaction was submitted but its receipt could not be confirmed. Check again below or look it up on the explorer. Do not pay again until you know the result.',
  },
  replaced: {
    kind: 'replaced',
    title: 'Transaction replaced or cancelled',
    message:
      'The transaction was replaced or cancelled in your wallet before it was confirmed. No payment was made. You can try again.',
  },
  unverified: {
    kind: 'unverified',
    title: 'Payment could not be verified',
    message:
      'The transaction was mined, but it did not contain the expected USDC transfer to the requested recipient. Do not treat this as paid. Check the transaction on the explorer.',
  },
  unknown: {
    kind: 'unknown',
    title: 'Something went wrong',
    message: 'The payment could not be completed. Nothing was marked as paid.',
  },
}

interface ErrorLike {
  name?: unknown
  code?: unknown
  message?: unknown
  shortMessage?: unknown
  cause?: unknown
}

/** Collects names, codes and messages from an error and its cause chain. */
function flatten(error: unknown): { names: string[]; codes: unknown[]; text: string } {
  const names: string[] = []
  const codes: unknown[] = []
  const texts: string[] = []
  let current: unknown = error
  for (let depth = 0; depth < 8 && current && typeof current === 'object'; depth += 1) {
    const e = current as ErrorLike
    if (typeof e.name === 'string') names.push(e.name)
    if (e.code !== undefined) codes.push(e.code)
    if (typeof e.shortMessage === 'string') texts.push(e.shortMessage)
    if (typeof e.message === 'string') texts.push(e.message)
    current = e.cause
  }
  if (typeof error === 'string') texts.push(error)
  return { names, codes, text: texts.join('\n').toLowerCase() }
}

/** Maps an error thrown while waiting for a receipt. A replaced or cancelled transaction never executed. */
export function classifyWaitError(error: unknown): TxFailure {
  const { names, text } = flatten(error)
  if (names.some((name) => name.includes('TransactionReplaced')) || /transaction was (replaced|cancelled)/.test(text)) {
    return FAILURES.replaced
  }
  return FAILURES.unconfirmed
}

/** Maps any thrown value onto a user-facing failure. */
export function classifyTxError(error: unknown): TxFailure {
  const { names, codes, text } = flatten(error)
  const named = (needle: string) => names.some((name) => name.includes(needle))

  if (codes.includes(4001) || named('UserRejected') || /user rejected|user denied|rejected the request|request rejected/.test(text)) {
    return FAILURES.rejected
  }
  if (named('ChainMismatch') || /chain mismatch|does not match the target chain|wrong network/.test(text)) {
    return FAILURES['wrong-network']
  }
  if (/transfer amount exceeds balance|exceeds balance|insufficient balance|insufficient usdc/.test(text)) {
    return FAILURES['insufficient-usdc']
  }
  if (named('InsufficientFunds') || /insufficient funds|gas required exceeds allowance|intrinsic gas/.test(text)) {
    return FAILURES['insufficient-gas']
  }
  if (
    named('HttpRequestError') ||
    named('TimeoutError') ||
    named('RpcRequestError') ||
    named('InvalidInputRpc') ||
    /failed to fetch|fetch failed|network request failed|timed out|timeout|http request failed|rpc/.test(text)
  ) {
    return FAILURES.network
  }
  if (named('ContractFunctionRevert') || named('ContractFunctionExecution') || /revert/.test(text)) {
    return FAILURES.reverted
  }
  return FAILURES.unknown
}
