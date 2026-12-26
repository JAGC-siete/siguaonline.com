/**
 * Contrato del formulario público de registro de negocio.
 * Lo comparten el componente y POST /api/mercado/inscriptions.
 * No crea ni cambia fichas: solo una solicitud pendiente de revisión, sea registro o reclamo.
 */

import { z } from 'zod'
import { VENDOR_CATEGORIES } from './categories'
import { MERCADO_SEO } from './home'
import { MAX_PHOTO_BYTES, MAX_PHOTOS } from './photos'
import {
  vendorCategorySchema,
  vendorDescriptionSchema,
  vendorHoursNoteSchema,
  vendorSlugSchema,
  vendorWhatsappSchema,
} from './schema'
import { MERCADO_DIRECTORY_WHATSAPP, vendorWhatsAppDigits } from './whatsapp'

export const VENDOR_APPLICATIONS_TABLE = 'mercado_vendor_applications'
export const VENDOR_APPLICATION_SOURCE = 'mercado-public'
export const VENDOR_APPLICATION_STATUSES = [
  'received',
  'reviewed',
  'approved',
  'rejected',
] as const

export type VendorApplicationStatus = (typeof VENDOR_APPLICATION_STATUSES)[number]

export const MERCADO_PRESENCE_PLANS = ['basic', 'featured_vip'] as const
export type MercadoPresencePlan = (typeof MERCADO_PRESENCE_PLANS)[number]

export const MERCADO_INSCRIPTION_AUTHORIZATION_TEXT =
  `Autorizo publicar los datos y las fotos de mi negocio en ${MERCADO_SEO.name} (${MERCADO_SEO.domain}) y confirmo el plan que elegí.`

/** A claim also states who is asking: the listing already exists and may not be theirs. */
export const MERCADO_CLAIM_AUTHORIZATION_TEXT =
  `Declaro que este negocio es mío o que su dueño me autorizó a actualizar sus datos. Autorizo publicarlos, con las fotos que envío, en ${MERCADO_SEO.name} (${MERCADO_SEO.domain}) y confirmo el plan que elegí.`

/** One message for every reason, so nobody can probe which listings are unpublished. */
export const MERCADO_CLAIM_UNAVAILABLE_MESSAGE =
  'No enviamos tu solicitud: ese negocio ya tiene un dueño confirmado o ya no está en el directorio. Si es tuyo, escríbenos por WhatsApp.'

export const MERCADO_PRESENCE_PLAN_COPY: Record<
  MercadoPresencePlan,
  { title: string; price: string }
> = {
  basic: {
    title: 'Básico',
    price: 'Gratis',
  },
  featured_vip: {
    title: 'Destacado',
    price: 'L. 1,500 al año',
  },
}

/** Only what the code does today: see sortVendorsForDirectory for the ordering. */
export const MERCADO_PLAN_FEATURES: ReadonlyArray<
  { text: string } & Record<MercadoPresencePlan, boolean>
> = [
  {
    text: 'Página propia con las fotos, la descripción, la dirección y el horario de tu negocio',
    basic: true,
    featured_vip: true,
  },
  {
    text: 'Botón para que tus clientes te escriban o te llamen',
    basic: true,
    featured_vip: true,
  },
  {
    text: 'Tu negocio sale antes que los del plan Básico en las listas del directorio, por un año',
    basic: false,
    featured_vip: true,
  },
]

export const MERCADO_PLAN_PAYMENT_NOTE =
  'En esta página no se cobra nada. Si eliges el Destacado, coordinamos el pago contigo por WhatsApp después de revisar tu solicitud.'

export function mercadoInscriptionHelpHref(
  message: string,
  supportWhatsApp = MERCADO_DIRECTORY_WHATSAPP
): string {
  return `https://wa.me/${vendorWhatsAppDigits(supportWhatsApp)}?text=${encodeURIComponent(message)}`
}

export function mercadoPresencePlanNotifyLabel(plan: MercadoPresencePlan): string {
  if (plan === 'featured_vip') {
    return 'Destacado, L. 1,500 al año (se coordina por WhatsApp; no hay ningún pago registrado)'
  }
  return 'Básico (gratuito)'
}

export function mercadoPresencePlanAdminLabel(plan: MercadoPresencePlan): string {
  if (plan === 'featured_vip') return 'Destacado · L. 1,500 / año'
  return 'Básico'
}

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

/** Base64 is a third longer than the file it carries. */
const MAX_PHOTO_BASE64 = Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 4

export const mercadoInscriptionSchema = z
  .object({
    /** Address or location, in the city or in the market. The name matches the stall_number column. */
    stallNumber: z
      .string()
      .trim()
      .min(1, 'Escribe la dirección o ubicación de tu negocio.')
      .max(120, 'La dirección no puede pasar de 120 caracteres. Déjala más corta.')
      .refine((value) => /[0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(value), {
        message: 'Escribe la dirección con letras o números, por ejemplo: Pasillo 1, local 8.',
      }),
    merchantName: z
      .string()
      .trim()
      .min(2, 'Escribe el nombre del propietario.')
      .max(80, 'El nombre del propietario no puede pasar de 80 caracteres.'),
    businessName: z
      .string()
      .trim()
      .min(2, 'Escribe el nombre del negocio.')
      .max(80, 'El nombre del negocio no puede pasar de 80 caracteres.'),
    /** Optional here because a claimed listing already has both; see newBusinessSchema. */
    category: z.preprocess(emptyToUndefined, vendorCategorySchema.optional()),
    description: z.preprocess(emptyToUndefined, vendorDescriptionSchema.optional()),
    hoursNote: z.preprocess(emptyToUndefined, vendorHoursNoteSchema.optional()),
    /** JPEG in base64, already shrunk by the browser. The server checks the bytes again. */
    photos: z
      .array(z.string().max(MAX_PHOTO_BASE64, 'Una de las fotos es muy pesada. Quítala y prueba con otra.'))
      .max(MAX_PHOTOS, `Puedes enviar hasta ${MAX_PHOTOS} fotos.`)
      .default([]),
    whatsapp: vendorWhatsappSchema,
    presencePlan: z.enum(MERCADO_PRESENCE_PLANS, {
      message: 'Elige un plan: Básico o Destacado.',
    }),
    authorized: z.literal(true, {
      message: 'Autoriza la publicación de los datos de tu negocio para enviar la solicitud.',
    }),
    /** Public slug of the listing the applicant says is theirs. The server resolves it to an id. */
    claimSlug: vendorSlugSchema.optional(),
    /**
     * Honeypot: el formulario lo pinta oculto y una persona nunca lo llena.
     * Si llega con texto, el endpoint responde éxito sin guardar nada.
     */
    website: z.string().max(200).optional(),
  })
  .strip()

/** A new business has no listing yet, so the request has to bring what the listing is about. */
const DESCRIBE_BUSINESS_MESSAGE = 'Cuenta en una o dos frases qué ofrece tu negocio.'
const newBusinessSchema = mercadoInscriptionSchema.extend({
  category: z.enum(VENDOR_CATEGORIES, { message: 'Elige la categoría de tu negocio.' }),
  description: z
    .string({ message: DESCRIBE_BUSINESS_MESSAGE })
    .trim()
    .min(10, DESCRIBE_BUSINESS_MESSAGE)
    .max(500, 'La descripción no puede pasar de 500 caracteres.'),
})

export type MercadoInscriptionInput = z.input<typeof mercadoInscriptionSchema>
export type MercadoInscription = z.output<typeof mercadoInscriptionSchema>

export function parseMercadoInscription(body: unknown): z.ZodSafeParseResult<MercadoInscription> {
  const isClaim = (body as { claimSlug?: unknown } | null)?.claimSlug !== undefined
  return (isClaim ? mercadoInscriptionSchema : newBusinessSchema).safeParse(body)
}

export function looksLikeInscriptionBot(inscription: MercadoInscription): boolean {
  return Boolean(inscription.website && inscription.website.trim().length > 0)
}

export function mercadoInscriptionFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'submit')
    // The visitor never typed the slug, so its own format messages would make no sense to them.
    if (!out[key]) out[key] = key === 'claimSlug' ? MERCADO_CLAIM_UNAVAILABLE_MESSAGE : issue.message
  }
  return out
}

export function mercadoInscriptionToApplicationRow(
  inscription: MercadoInscription,
  receivedAt: Date,
  /** Resolved on the server from claimSlug; never an id sent by the visitor. */
  claimVendorId: string | null = null,
  /** Files already stored in the private bucket. */
  photoPaths: string[] = []
) {
  return {
    stall_number: inscription.stallNumber,
    merchant_name: inscription.merchantName,
    business_name: inscription.businessName,
    whatsapp: inscription.whatsapp,
    presence_plan: inscription.presencePlan,
    authorized_at: receivedAt.toISOString(),
    authorization_text: claimVendorId
      ? MERCADO_CLAIM_AUTHORIZATION_TEXT
      : MERCADO_INSCRIPTION_AUTHORIZATION_TEXT,
    status: 'received' as const,
    source: VENDOR_APPLICATION_SOURCE,
    claim_vendor_id: claimVendorId,
    category: inscription.category ?? null,
    description: inscription.description ?? null,
    hours_note: inscription.hoursNote ?? null,
    photo_paths: photoPaths,
  }
}
