/**
 * Mensajes de WhatsApp: del cliente al negocio, del negocio al cliente y a Sigua Online.
 * Sin carrito ni checkout.
 */

import { sellsGoods } from './buy-flow'
import type { VendorCategory } from './categories'
import { MERCADO_SEO } from './home'
import type { PublicVendorCard } from './schema'

/** Soporte de Sigua Online. Nunca es el contacto de un negocio. */
export const MERCADO_DIRECTORY_WHATSAPP = '50432226773'

export function vendorWhatsAppDigits(whatsapp: string): string {
  const digits = whatsapp.replace(/\D/g, '')
  if (digits.length === 8) return `504${digits}`
  return digits
}

/** `tel:` link with the country code, so it also dials from a foreign line. */
export function vendorPhoneHref(phone: string): string {
  return `tel:+${vendorWhatsAppDigits(phone)}`
}

export function vendorWhatsAppLabel(category: VendorCategory, size: 'card' | 'hero' | 'bar'): string {
  if (!sellsGoods(category)) return 'Escribir por WhatsApp'
  return size === 'card' ? 'Pedir y Recoger' : 'Reservar por WhatsApp'
}

/** Only the opening line: the customer adds what they want, in their own words. */
export function vendorReservationMessage(vendor: Pick<PublicVendorCard, 'name' | 'category'>): string {
  const ask = sellsGoods(vendor.category) ? 'Quisiera hacer un pedido.' : 'Quisiera más información.'
  return `Hola, vi ${vendor.name} en ${MERCADO_SEO.shortName}. ${ask}`
}

export function vendorReadyForPickupMessage(
  vendor: Pick<PublicVendorCard, 'name' | 'stallLocation'>
): string {
  const stall = vendor.stallLocation ?? 'el negocio'
  return `Hola, tu pedido en ${vendor.name} ya está listo. Pasa a recogerlo en ${stall}. Lleva tu comprobante de transferencia si pagaste por BAC.`
}

export function vendorWhatsAppHref(whatsapp: string, vendorName: string): string {
  const digits = vendorWhatsAppDigits(whatsapp)
  const text = encodeURIComponent(
    `Hola, vi tu negocio ${vendorName} en ${MERCADO_SEO.name} (${MERCADO_SEO.domain}).`
  )
  return `https://wa.me/${digits}?text=${text}`
}

/** null when the business has no WhatsApp: a customer is never sent to someone else's number. */
export function vendorReservationHref(
  vendor: Pick<PublicVendorCard, 'name' | 'whatsapp' | 'category'>
): string | null {
  if (!vendor.whatsapp) return null
  const digits = vendorWhatsAppDigits(vendor.whatsapp)
  return `https://wa.me/${digits}?text=${encodeURIComponent(vendorReservationMessage(vendor))}`
}

export function vendorReadyHref(
  vendor: Pick<PublicVendorCard, 'name' | 'stallLocation' | 'whatsapp'>
): string | null {
  if (!vendor.whatsapp) return null
  const digits = vendorWhatsAppDigits(vendor.whatsapp)
  return `https://wa.me/${digits}?text=${encodeURIComponent(vendorReadyForPickupMessage(vendor))}`
}

/** Writes to Sigua Online, not to the business: fix or remove a listing. */
export function directoryCorrectionHref(
  vendorName: string,
  listingUrl: string,
  supportWhatsApp = MERCADO_DIRECTORY_WHATSAPP
): string {
  const text = `Hola, ${MERCADO_SEO.shortName}. Quiero pedir que corrijan o quiten la ficha de ${vendorName}: ${listingUrl}`
  return `https://wa.me/${vendorWhatsAppDigits(supportWhatsApp)}?text=${encodeURIComponent(text)}`
}
