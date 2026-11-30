import { useMemo, useRef, useState } from 'react'
import { RequestCard, type DraftPreview } from '@/components/RequestCard'
import { RequestForm, type FormValues } from '@/components/RequestForm'
import { useShareBase } from '@/hooks/useShareBase'
import { useWallet } from '@/hooks/useWallet'
import {
  buildPaymentUrl,
  createPaymentRequest,
  type PaymentRequest,
  type RequestField,
} from '@/lib/paymentRequest'
import { validateAmount, validateRecipient } from '@/lib/validation'

const EMPTY: FormValues = { recipient: '', amount: '', note: '', ref: '' }
const FIELDS: RequestField[] = ['recipient', 'amount', 'note', 'ref']
const NONE_TOUCHED: Record<RequestField, boolean> = { recipient: false, amount: false, note: false, ref: false }

/** Request form plus live preview and, after generation, the QR code and share actions. */
export function CreateWorkspace() {
  const [values, setValues] = useState<FormValues>(EMPTY)
  const [touched, setTouched] = useState(NONE_TOUCHED)
  const [submitted, setSubmitted] = useState(false)
  const [generated, setGenerated] = useState<PaymentRequest | null>(null)
  const shareBase = useShareBase()
  const { address } = useWallet()
  const previewRef = useRef<HTMLDivElement>(null)

  const validation = useMemo(() => createPaymentRequest(values), [values])
  const errors = validation.ok ? {} : validation.errors
  const visible = Object.fromEntries(FIELDS.map((f) => [f, submitted || touched[f]])) as Record<RequestField, boolean>

  // One URL, built once, used by Copy, Share, Open and the QR code.
  const url = useMemo(
    () => (generated && shareBase ? buildPaymentUrl(shareBase, generated) : null),
    [generated, shareBase],
  )

  const draft: DraftPreview = useMemo(() => {
    const recipient = validateRecipient(values.recipient)
    const amount = validateAmount(values.amount)
    return {
      recipient: recipient.ok ? recipient.value : null,
      amount: amount.ok ? amount.value.canonical : null,
      note: values.note.trim(),
      ref: values.ref.trim(),
    }
  }, [values])

  const handleChange = (field: RequestField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setGenerated(null)
  }

  const handleSubmit = () => {
    if (generated) return
    setSubmitted(true)
    if (!validation.ok) {
      const first = FIELDS.find((field) => validation.errors[field])
      if (first) document.getElementById(first)?.focus()
      return
    }
    setGenerated(validation.request)
    if (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1023px)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() =>
        previewRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }),
      )
    }
  }

  const handleReset = () => {
    setValues(EMPTY)
    setTouched(NONE_TOUCHED)
    setSubmitted(false)
    setGenerated(null)
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <RequestForm
        values={values}
        errors={errors}
        visible={visible}
        generated={generated !== null}
        connectedAddress={address}
        onChange={handleChange}
        onBlur={(field) => setTouched((current) => ({ ...current, [field]: true }))}
        onSubmit={handleSubmit}
      />
      <div ref={previewRef} className="scroll-mt-28 lg:sticky lg:top-24">
        <RequestCard draft={draft} generated={generated} url={url} shareBase={shareBase} onReset={handleReset} />
      </div>
    </div>
  )
}
