/**
 * Plantillas WhatsApp del modelo Pickup (reserva → listo → recoger).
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

function perishableHint(category: VendorCategory): string {
  switch (category) {
    case 'carnes':
      return ' Por favor confírmame el corte (ej. fino / grueso) y si lo quieres empapado.'
    case 'frutas':
      return ' Por favor confírmame el nivel de madurez (verde / maduro / para hoy).'
    case 'verduras':
      return ' Por favor confírmame si lo quieres recién cortado o para guardar.'
    case 'comida':
      return ' Por favor confírmame para qué hora me lo apartas.'
    default:
      return ''
  }
}

/** `tel:` link with the country code, so it also dials from a foreign line. */
export function vendorPhoneHref(phone: string): string {
  return `tel:+${vendorWhatsAppDigits(phone)}`
}

export function vendorWhatsAppLabel(category: VendorCategory, size: 'card' | 'hero' | 'bar'): string {
  if (!sellsGoods(category)) return 'Escribir por WhatsApp'
  return size === 'card' ? 'Pedir y Recoger' : 'Reservar por WhatsApp'
}

export function vendorReservationMessage(
  vendor: Pick<PublicVendorCard, 'name' | 'stallLocation' | 'products' | 'category'>,
  options?: { product?: string }
): string {
  if (!sellsGoods(vendor.category)) {
    return `Hola, vengo de ${MERCADO_SEO.domain} y vi ${vendor.name}. Quisiera más información.`
  }
  const stall = vendor.stallLocation
    ? ` Quiero reservar para recoger en ${vendor.stallLocation}.`
    : ' Quiero reservar para recoger en el negocio.'
  const product =
    options?.product?.trim() ||
    (vendor.products[0] ? vendor.products[0] : null)
  const interest = product
    ? ` Me gustaría reservar ${product} para recoger hoy.`
    : vendor.products.length > 0
      ? ` Me interesa: ${vendor.products.join(', ')}.`
      : ''
  const hint = perishableHint(vendor.category as VendorCategory)
  return `Hola, vengo de ${MERCADO_SEO.domain} y quiero pedir en ${vendor.name}.${stall}${interest}${hint}`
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
  vendor: Pick<PublicVendorCard, 'name' | 'stallLocation' | 'products' | 'whatsapp' | 'category'>,
  options?: { product?: string }
): string | null {
  if (!vendor.whatsapp) return null
  const digits = vendorWhatsAppDigits(vendor.whatsapp)
  return `https://wa.me/${digits}?text=${encodeURIComponent(
    vendorReservationMessage(vendor, options)
  )}`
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
