import { Check, Sparkles } from 'lucide-react'
import { Button, Card, Field, TextArea, TextInput } from '@/components/ui'
import { MAX_NOTE_LENGTH, MAX_REF_LENGTH } from '@/lib/validation'
import type { RequestErrors, RequestField } from '@/lib/paymentRequest'

export interface FormValues {
  recipient: string
  amount: string
  note: string
  ref: string
}

interface RequestFormProps {
  values: FormValues
  errors: RequestErrors
  /** Fields whose errors are visible (touched, or all after a submit attempt). */
  visible: Record<RequestField, boolean>
  generated: boolean
  connectedAddress: string | undefined
  onChange: (field: RequestField, value: string) => void
  onBlur: (field: RequestField) => void
  onSubmit: () => void
}

export function RequestForm({
  values,
  errors,
  visible,
  generated,
  connectedAddress,
  onChange,
  onBlur,
  onSubmit,
}: RequestFormProps) {
  const err = (field: RequestField) => (visible[field] ? errors[field] : undefined)

  return (
    <Card className="p-5 sm:p-8">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
        className="flex flex-col gap-5"
      >
        <div>
          <h2 className="display text-2xl font-bold">Request a payment</h2>
          <p className="mt-1 text-sm text-muted">USDC on Arc Testnet. Everything is stored in the link itself.</p>
        </div>

        <Field
          id="recipient"
          label="Recipient wallet address"
          error={err('recipient')}
          hint="The address that will receive the USDC."
        >
          <TextInput
            id="recipient"
            name="recipient"
            value={values.recipient}
            onChange={(event) => onChange('recipient', event.target.value)}
            onBlur={() => onBlur('recipient')}
            placeholder="0x…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            invalid={Boolean(err('recipient'))}
            aria-describedby={err('recipient') ? 'recipient-error' : 'recipient-hint'}
            className="font-mono text-sm"
          />
          {connectedAddress && values.recipient.trim().toLowerCase() !== connectedAddress.toLowerCase() ? (
            <button
              type="button"
              onClick={() => onChange('recipient', connectedAddress)}
              className="mt-2.5 min-h-[32px] text-xs font-semibold text-cyan transition-colors hover:text-cyan-soft"
            >
              Use my connected wallet
            </button>
          ) : null}
        </Field>

        <Field id="amount" label="Amount" error={err('amount')} hint="Up to 6 decimal places.">
          <div className="relative">
            <TextInput
              id="amount"
              name="amount"
              inputMode="decimal"
              value={values.amount}
              onChange={(event) => onChange('amount', event.target.value)}
              onBlur={() => onBlur('amount')}
              placeholder="0.00"
              autoComplete="off"
              invalid={Boolean(err('amount'))}
              aria-describedby={err('amount') ? 'amount-error' : 'amount-hint'}
              className="display pr-20 text-2xl font-bold tabular-nums"
            />
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold text-muted">
              USDC
            </span>
          </div>
        </Field>

        <Field
          id="note"
          label="Description"
          optional
          error={err('note')}
          hint="Stored inside the link, so anyone with the link can read it. Do not add sensitive information."
        >
          <TextArea
            id="note"
            name="note"
            rows={2}
            maxLength={MAX_NOTE_LENGTH * 2}
            value={values.note}
            onChange={(event) => onChange('note', event.target.value)}
            onBlur={() => onBlur('note')}
            placeholder="What is this payment for?"
            invalid={Boolean(err('note'))}
            aria-describedby={err('note') ? 'note-error' : undefined}
          />
          <p className="mt-1.5 text-right text-xs tabular-nums text-subtle">
            {Array.from(values.note.trim()).length}/{MAX_NOTE_LENGTH}
          </p>
        </Field>

        <Field id="ref" label="Reference label" optional error={err('ref')} hint="For example an invoice number.">
          <TextInput
            id="ref"
            name="ref"
            value={values.ref}
            onChange={(event) => onChange('ref', event.target.value)}
            onBlur={() => onBlur('ref')}
            placeholder="INV-0001"
            autoComplete="off"
            maxLength={MAX_REF_LENGTH * 2}
            invalid={Boolean(err('ref'))}
            aria-describedby={err('ref') ? 'ref-error' : 'ref-hint'}
          />
        </Field>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={generated}
          icon={generated ? <Check className="size-5" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
        >
          {generated ? 'Request generated' : 'Generate Payment Request'}
        </Button>
        {generated ? (
          <p className="-mt-2 text-center text-xs text-subtle">Edit any field to generate a new request.</p>
        ) : null}
      </form>
    </Card>
  )
}
