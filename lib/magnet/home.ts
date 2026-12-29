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

/** One-line fix under each pain point from DEMO_LOCAL_COPY.problem, in the same order. */
export const HOME_PROBLEM_SOLUTIONS = [
  'Apareces en Google Maps',
  'Tus clientes reservan solos',
  'Tu lista de precios y un botón de WhatsApp',
  'Inventario y cuentas en tu panel',
] as const

export const HOME_OFFER_COPY = {
  included: 'Incluido',
} as const

export type HomeExampleId = 'barberia' | 'ferreteria' | 'clinica'

export const HOME_EXAMPLE_IDS: readonly HomeExampleId[] = ['barberia', 'ferreteria', 'clinica']

export function homeExamplePath(id: HomeExampleId): string {
  return `/ejemplos/${id}`
}

export const HOME_EXAMPLES_COPY = {
  title: 'Mira cómo queda',
  lead: 'Tres páginas de ejemplo, una por tipo de negocio. Toca una para verla completa.',
  badge: 'Ejemplo',
  open: 'Ver ejemplo completo',
  kinds: {
    barberia: 'Servicio con cita',
    ferreteria: 'Comercio con inventario',
    clinica: 'Servicio con reservas',
  } satisfies Record<HomeExampleId, string>,
  soldOut: 'Agotado',
} as const

export const HOME_STEPS_COPY = {
  title: 'Cómo trabajamos',
  steps: [
    { title: 'Nos cuentas de tu negocio', body: 'Llenas el formulario en dos minutos o nos escribes por WhatsApp.' },
    { title: 'Te mandamos tu boceto por WhatsApp', body: 'Ves tu página armada con tu nombre, tus precios y tu horario.' },
    { title: 'Lo apruebas y lo publicamos', body: 'Si quieres cambiar algo, nos dices y lo ajustamos antes.' },
    { title: 'Pagas desde ese momento', body: 'Antes de aprobar no te cobramos nada.' },
  ],
  delivery: 'Tiempo de entrega: [días]',
} as const

export const HOME_FAQ_PENDING = '[Respuesta pendiente]'

export const HOME_FAQ = [
  { question: '¿Quién hace mi página?', answer: HOME_FAQ_PENDING },
  { question: '¿Cuánto tarda?', answer: HOME_FAQ_PENDING },
  {
    question: '¿Necesito saber de computadoras?',
    answer: 'No. Nos mandas tus datos y fotos por WhatsApp y nosotros la armamos.',
  },
  { question: '¿Puedo cambiar precios y fotos después?', answer: HOME_FAQ_PENDING },
  { question: '¿Qué pasa si dejo de pagar?', answer: HOME_FAQ_PENDING },
  { question: '¿Tengo mi propio dominio, como minegocio.com?', answer: HOME_FAQ_PENDING },
  { question: '¿Cómo pago?', answer: HOME_FAQ_PENDING },
] as const

export const HOME_FORM_COPY = {
  lead: 'Dos pasos y listo. Te respondemos por WhatsApp.',
  step1: 'Tu negocio',
  step2: 'Contacto y extras',
  stepOf: (n: number) => `Paso ${n} de 2`,
  next: 'Siguiente',
  back: 'Volver',
  promise: 'Te escribimos por WhatsApp en [plazo] con tu boceto. No te cobramos nada hasta que lo apruebes.',
  success: (phone: string) => `Listo. Te escribimos por WhatsApp al ${phone}.`,
  successNoCharge: 'No te cobramos nada hasta que lo apruebes.',
  successDraft: 'Ver el primer borrador de tu página',
  mapsIncluded: 'El perfil de Google Maps va incluido sin costo.',
  emailHint: 'Si lo dejas, ahí te mandamos el acceso a tu panel.',
  whatsappLabel: 'Tu WhatsApp',
  whatsappHint: '8 dígitos, por ejemplo 9876 5432',
  whatsappError: 'Escribe tu WhatsApp de 8 dígitos, por ejemplo 9876 5432.',
  networkError: 'No se pudo enviar. Revisa tu conexión e intenta de nuevo.',
} as const

/**
 * Honduran mobile or landline: 8 digits starting with 2, 3, 7, 8 or 9, with an optional +504 in front.
 * Returns the 8 digits formatted "9876 5432", or null.
 */
export function parseHondurasPhone(value: string): string | null {
  let digits = value.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('504')) digits = digits.slice(3)
  if (!/^[23789]\d{7}$/.test(digits)) return null
  return `${digits.slice(0, 4)} ${digits.slice(4)}`
}

export const HOME_FOOTER_COPY = {
  tagline: 'Más clientes con tu negocio en la web',
  whatsapp: 'WhatsApp [número de Webycitas]',
  email: '[correo de Webycitas]',
  country: 'Honduras',
} as const

export const HOME_FLOAT_LABEL = 'Escríbenos por WhatsApp'

export const EXAMPLE_BAND_COPY = {
  text: 'Esto es un ejemplo de página hecha con Webycitas.',
  textShort: 'Página de ejemplo',
  cta: 'Pide la tuya',
  back: 'Volver a Webycitas',
  testimonialsSuffix: ' (ejemplo)',
} as const
