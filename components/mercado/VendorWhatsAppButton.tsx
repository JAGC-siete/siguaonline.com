import { Phone } from 'lucide-react'
import WhatsAppGlyph from './WhatsAppGlyph'
import { vendorPhoneHref, vendorReservationHref, vendorWhatsAppLabel } from '../../lib/mercado/whatsapp'
import { MERCADO_WA_CLICK_API_PATH } from '../../lib/mercado/paths'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import styles from './mercado.module.css'

type ContactSize = 'card' | 'hero' | 'bar'

const WHATSAPP_CLASS: Record<ContactSize, string> = {
  card: `${styles.waPulse} min-h-14 text-base shadow-md`,
  hero: `${styles.heroWa} min-h-16 text-lg shadow-md`,
  bar: `${styles.heroWa} min-h-14 text-base shadow-md`,
}

const CALL_CLASS: Record<ContactSize, string> = {
  card: 'min-h-12 text-base',
  hero: 'min-h-16 text-lg',
  bar: 'min-h-14 text-base',
}

const buttonBase = 'flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold'

export function trackContact(vendorId: string | undefined, channel: 'whatsapp' | 'phone') {
  if (!vendorId) return
  const body = JSON.stringify({ vendorId, channel })
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon(MERCADO_WA_CLICK_API_PATH, blob)
      return
    }
  } catch {
    // fall through
  }
  void fetch(MERCADO_WA_CLICK_API_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {})
}

/** The business's own WhatsApp and phone. Renders nothing when it has neither. */
export default function VendorContactButtons({
  vendor,
  size = 'card',
}: {
  vendor: PublicVendorCard
  size?: ContactSize
}) {
  const whatsappHref = vendorReservationHref(vendor)
  const { phone } = vendor
  if (!whatsappHref && !phone) return null

  const layout = { card: 'flex-col', hero: 'flex-col sm:flex-row', bar: 'flex-row' }[size]
  const callTone = whatsappHref
    ? 'border-2 border-[#2a1810] bg-white text-[#2a1810] hover:bg-[#efe6d8]'
    : 'flex-1 bg-[#2a1810] text-white shadow-md hover:bg-[#3d2618]'

  return (
    <div className={`flex gap-2 ${layout}`}>
      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonBase} flex-1 bg-green-500 text-white hover:bg-green-600 ${WHATSAPP_CLASS[size]}`}
          onClick={() => trackContact(vendor.id, 'whatsapp')}
        >
          <WhatsAppGlyph className="h-6 w-6 shrink-0" />
          {vendorWhatsAppLabel(vendor.category)}
        </a>
      )}
      {phone && (
        <a
          href={vendorPhoneHref(phone)}
          className={`${buttonBase} ${callTone} ${CALL_CLASS[size]}`}
          onClick={() => trackContact(vendor.id, 'phone')}
        >
          <Phone className="h-5 w-5 shrink-0" aria-hidden />
          {size === 'hero' ? `Llamar al ${phone}` : 'Llamar'}
        </a>
      )}
    </div>
  )
}
