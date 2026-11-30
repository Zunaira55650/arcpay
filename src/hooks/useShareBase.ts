import { useEffect, useState } from 'react'
import { getShareBase } from '@/lib/share'

/**
 * Resolves the base URL used for every link the user copies, shares or encodes in a QR.
 * Returns null until it is known, so share controls can stay disabled.
 */
export function useShareBase(): string | null {
  const [base, setBase] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    void getShareBase().then((value) => {
      if (active) setBase(value)
    })
    return () => {
      active = false
    }
  }, [])
  return base
}
