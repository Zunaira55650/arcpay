import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { copyText } from '@/lib/clipboard'

/** Copies text and exposes a short-lived `copied` flag for button feedback. */
export function useCopy(resetMs = 2000) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text: string, label = 'Copied to clipboard') => {
      const ok = await copyText(text)
      if (!ok) {
        toast.error('Copy failed. Select the text and copy it manually.')
        return false
      }
      setCopied(true)
      toast.success(label)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), resetMs)
      return true
    },
    [resetMs],
  )

  return { copied, copy }
}
