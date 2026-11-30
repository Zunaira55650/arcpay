import { motion } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'

interface PaymentQrProps {
  value: string
  size?: number
}

/** QR code rendered locally as SVG. High contrast on white so phone cameras read it reliably. */
export function PaymentQr({ value, size = 208 }: PaymentQrProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative inline-flex max-w-full overflow-hidden rounded-2xl bg-white p-3 shadow-[8px_8px_22px_rgba(1,4,14,0.65),-5px_-5px_14px_rgba(130,170,255,0.08),0_0_0_1px_rgba(255,255,255,0.9)]"
    >
      <QRCodeSVG
        value={value}
        size={size}
        level="M"
        marginSize={0}
        bgColor="#ffffff"
        fgColor="#070b16"
        role="img"
        aria-label="QR code for this payment request"
        className="h-auto max-w-full"
        style={{ width: size, maxWidth: '100%', height: 'auto' }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1/3 animate-sweep bg-gradient-to-b from-transparent via-accent/25 to-transparent"
      />
    </motion.div>
  )
}
