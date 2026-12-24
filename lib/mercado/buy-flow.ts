import type { VendorCategory } from './categories'
import type { PublicVendorCard } from './schema'

export interface VendorBuyStep {
  key: 'write' | 'reserve' | 'pickup'
  title: string
  body: string
}

const SERVICE_CATEGORIES: readonly VendorCategory[] = ['salud', 'belleza', 'hospedaje', 'servicios']

export function isServiceCategory(category: VendorCategory) {
  return SERVICE_CATEGORIES.includes(category)
}

/** Food and market goods: the only businesses where "order it and pick it up" is true. */
export function sellsGoods(category: VendorCategory) {
  return !isServiceCategory(category) && category !== 'ferreteria' && category !== 'otros'
}

function askCopy(category: VendorCategory, products: string[]) {
  const sample = products.slice(0, 2).join(' o ') || 'tu pedido'
  switch (category) {
    case 'carnes':
      return 'Pide tus cortes favoritos por WhatsApp.'
    case 'comida':
      return `Pide ${sample} por WhatsApp antes de que se acabe la olla.`
    case 'verduras':
    case 'frutas':
      return `Pide ${sample} por WhatsApp, recién cortado.`
    default:
      return `Pide ${sample} por WhatsApp.`
  }
}

function reserveCopy(vendor: PublicVendorCard) {
  const acceptsBac = vendor.paymentMethods.includes('transferencia_bac')
  const acceptsCash = vendor.paymentMethods.includes('efectivo')
  if (acceptsBac && vendor.category === 'carnes') {
    return 'Confirma tu pedido con una transferencia BAC.'
  }
  if (acceptsBac && acceptsCash) {
    return 'Confirma tu pedido. Pagas con transferencia BAC o en efectivo al recoger.'
  }
  if (acceptsBac) {
    return 'Confirma tu pedido con una transferencia BAC.'
  }
  if (acceptsCash) {
    return 'Confirma tu pedido y paga al recoger.'
  }
  return 'Confirma tu pedido con el negocio y pregunta cómo puedes pagar.'
}

export function vendorBuySteps(vendor: PublicVendorCard): VendorBuyStep[] {
  if (!sellsGoods(vendor.category)) return []
  const stall = vendor.stallLocation ?? 'el negocio'
  return [
    { key: 'write', title: 'Escríbenos', body: askCopy(vendor.category, vendor.products) },
    { key: 'reserve', title: 'Reserva', body: reserveCopy(vendor) },
    { key: 'pickup', title: 'Recoge', body: `Pasa por ${stall} sin hacer fila.` },
  ]
}

/** The steps talk about ordering by WhatsApp, so they need a number to write to. */
export function vendorHowToBuy(vendor: PublicVendorCard): VendorBuyStep[] {
  return vendor.whatsapp ? vendorBuySteps(vendor) : []
}
