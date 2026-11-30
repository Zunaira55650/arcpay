export function shortAddress(address: string, head = 6, tail = 4): string {
  if (address.length <= head + tail + 1) return address
  return `${address.slice(0, head)}…${address.slice(-tail)}`
}

/** Formats a canonical decimal string with thousands separators and at least 2 fraction digits. */
export function formatUsdcDisplay(canonical: string): string {
  const [whole = '0', fraction = ''] = canonical.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${grouped}.${fraction.padEnd(2, '0')}`
}

export const cn = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ')

/**
 * Font-size classes for a hero amount. Long values step down so they never overflow a phone screen.
 * Full class names are written out so Tailwind can see them.
 */
export function amountTextClass(display: string, size: 'card' | 'page' = 'card'): string {
  const long = display.length > 14
  const medium = display.length > 9
  if (size === 'page') {
    return long ? 'text-3xl sm:text-4xl' : medium ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-7xl'
  }
  return long ? 'text-2xl sm:text-4xl' : medium ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'
}
