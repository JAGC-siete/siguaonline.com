import type { VendorCategory } from './categories'
import type { PublicVendorCard } from './schema'

export interface VendorBuyStep {
  key: 'write' | 'agree' | 'receive'
  title: string
  body: string
}

const SERVICE_CATEGORIES: readonly VendorCategory[] = ['salud', 'belleza', 'hospedaje', 'servicios']

export function isServiceCategory(category: VendorCategory) {
  return SERVICE_CATEGORIES.includes(category)
}

/** Beauty holds salons and barbershops next to perfume and cosmetics shops: both words fit it. */
const MIXED_CATEGORIES: readonly VendorCategory[] = ['belleza']

/** Heading over a listing's products, which for some categories are services. */
export function vendorOfferHeading(category: VendorCategory) {
  if (MIXED_CATEGORIES.includes(category)) return 'Productos y servicios'
  return isServiceCategory(category) ? 'Servicios' : 'Productos principales'
}

/** schema.org type of what a listing offers. Thing when the category mixes both. */
export function vendorOfferType(category: VendorCategory): 'Product' | 'Service' | 'Thing' {
  if (MIXED_CATEGORIES.includes(category)) return 'Thing'
  return isServiceCategory(category) ? 'Service' : 'Product'
}

/** Food and goods: the businesses where placing an order by message makes sense. */
export function sellsGoods(category: VendorCategory) {
  return !isServiceCategory(category) && category !== 'ferreteria' && category !== 'otros'
}

/** True for a restaurant, a butcher or a clothes shop: no product, payment or delivery is assumed. */
const VENDOR_BUY_STEPS: VendorBuyStep[] = [
  { key: 'write', title: 'Escríbele', body: 'Dile por WhatsApp qué quieres y para cuándo.' },
  { key: 'agree', title: 'Ponte de acuerdo', body: 'Pregunta el precio y cómo puedes pagar.' },
  { key: 'receive', title: 'Recibe tu pedido', body: 'Pregunta si hacen entregas o si pasas por él.' },
]

/** The steps talk about ordering by WhatsApp, so they need a number to write to. */
export function vendorHowToBuy(vendor: Pick<PublicVendorCard, 'category' | 'whatsapp'>): VendorBuyStep[] {
  return vendor.whatsapp && sellsGoods(vendor.category) ? VENDOR_BUY_STEPS : []
}
