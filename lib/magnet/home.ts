/**
 * Copy and helpers for the redesigned Webycitas home (hero, pricing).
 * Prices come from WEBYCITAS_PRICES so the page never drifts from the offer.
 */

import { suiteSupportWhatsAppDigits } from '../suite/upgrade'
import { WEBYCITAS_PRICES, WEBYCITAS_PRICING_PACKS, formatLempiras } from './demo-local'

export type BillingPeriod = 'monthly' | 'yearly'

export const HOME_WHATSAPP_MESSAGE = 'Hola, quiero información sobre mi página con Webycitas'

/**
 * wa.me with the message already written. Without a configured number wa.me opens
 * WhatsApp's contact picker, so the button still works while the number is pending.
 */
export function webycitasWhatsAppHref(message: string = HOME_WHATSAPP_MESSAGE): string {
  const phone = suiteSupportWhatsAppDigits()
  return `https://wa.me/${phone ?? ''}?text=${encodeURIComponent(message)}`
}

export const HOME_HERO_COPY = {
  whatsappLink: 'o escríbenos por WhatsApp',
  guarantees: ['Boceto gratis', 'Maps incluido', 'Sin comisión por cita'],
  exampleBadge: 'Ejemplo de página',
} as const

export function yearlyAmount(monthly: number): number {
  return monthly * WEBYCITAS_PRICES.paidMonthsPerYear
}

export function yearlySaving(monthly: number): number {
  return monthly * 12 - yearlyAmount(monthly)
}

export type HomePlanId = (typeof WEBYCITAS_PRICING_PACKS)[number]['id']

/** "Página + módulos" is the recommended plan: it starts at the page price and grows with the business. */
export const HOME_RECOMMENDED_PLAN: HomePlanId = 'modulos'

const pageWithBooking = WEBYCITAS_PRICES.pageMonthly + WEBYCITAS_PRICES.moduleMonthly

export const HOME_PLAN_FEATURES: Record<HomePlanId, readonly string[]> = {
  pagina: [
    'Tu página con servicios, precios y horario',
    'Botón de WhatsApp para que te escriban',
    'Perfil de Google Maps incluido',
  ],
  modulos: [
    'Todo lo de Página propia',
    'Suma reservas, inventario, clientes (CRM) o contabilidad',
    'Activas un módulo cuando lo necesites',
  ],
  todo: [
    'Página y perfil de Google Maps',
    'Reservas en línea',
    'Inventario y ventas',
    'Clientes (CRM) y contabilidad',
  ],
}

/** Worked example under the modular plan, so the "+ L. 250" reads as a real total. */
export function modularExample(period: BillingPeriod): string {
  return period === 'monthly'
    ? `Ejemplo: página + reservas = ${formatLempiras(pageWithBooking)}/mes`
    : `Ejemplo: página + reservas = ${formatLempiras(yearlyAmount(pageWithBooking))}/año`
}

export const HOME_PRICING_COPY = {
  eyebrow: 'Precios',
  monthly: 'Mensual',
  yearly: 'Anual',
  yearlyBadge: '2 meses gratis',
  recommended: 'Recomendado',
  cta: 'Quiero mi boceto',
  whatsapp: '¿Dudas? Pregúntanos por WhatsApp',
} as const
