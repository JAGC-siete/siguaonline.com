/**
 * What an application may do to the directory: take over an existing listing (a claim) or
 * start a new one. Pure rules, shared by the operator API and its screens.
 */

import { isVendorCategory } from './categories'
import { mercadoAdminEditPath } from './paths'
import type { MercadoPresencePlan, VendorApplicationStatus } from './inscription-schema'
import type { CreateVendorPayload, UpdateVendorInput, VendorStatus } from './schema'
import type { VendorRow } from './vendors-db'

/** /app/mercado/fichas/<listing>?reclamo=<application>: the edit screen in claim review mode. */
export const CLAIM_REVIEW_QUERY = 'reclamo'

export function claimReviewPath(vendorId: string, applicationId: string): string {
  return `${mercadoAdminEditPath(vendorId)}?${CLAIM_REVIEW_QUERY}=${encodeURIComponent(applicationId)}`
}

export interface ClaimApplication {
  claim_vendor_id: string | null
  vendor_id: string | null
  status: VendorApplicationStatus
}

export interface ApplicationPhoto {
  path: string
  url: string
}

/** Row of GET /api/admin/mercado/applications. */
export interface OperatorApplication extends ClaimApplication {
  id: string
  stall_number: string
  merchant_name: string
  business_name: string
  whatsapp: string
  presence_plan: MercadoPresencePlan
  authorized_at: string
  notified_at: string | null
  created_at: string
  /** The four below are empty on requests sent before the form asked for them. */
  category: string | null
  description: string | null
  hours_note: string | null
  /** Links to private files; they stop working after an hour. Empty once the request is closed. */
  photos: ApplicationPhoto[]
  /** The listing behind claim_vendor_id; both are null on a request for a new listing. */
  claimed_listing: {
    id: string
    name: string
    slug: string
    status: VendorStatus
    is_unclaimed: boolean
  } | null
}

export type ClaimRefusal =
  | 'missing'
  | 'not_a_claim'
  | 'other_listing'
  | 'already_approved'
  | 'rejected'
  | 'listing_taken'
  | 'listing_linked'

export const CLAIM_REFUSAL_MESSAGE: Record<ClaimRefusal, string> = {
  missing: 'No encontramos esa solicitud. Vuelve a Solicitudes y ábrela de nuevo.',
  not_a_claim: 'Esa solicitud no reclama ninguna ficha. Apruébala desde Solicitudes con «Crear ficha».',
  other_listing: 'Ese reclamo es de otra ficha. Ábrelo desde Solicitudes para ver la ficha correcta.',
  already_approved: 'Esta solicitud ya está aprobada.',
  rejected: 'Esta solicitud está descartada. Para aprobarla, primero márcala como «Recibida» en Solicitudes.',
  listing_taken: 'Esta ficha ya tiene un dueño confirmado, así que este reclamo no se puede aprobar.',
  listing_linked:
    'Esta ficha todavía está ligada a otra solicitud aprobada. Ábrela en Fichas, guárdala otra vez y vuelve a aprobar este reclamo.',
}

/**
 * null = the operator may approve this application as a claim of this listing.
 * hasApprovedApplication: another application already points to the listing (vendor_id is unique).
 */
export function claimRefusal(
  application: ClaimApplication | null,
  vendor: Pick<VendorRow, 'id' | 'is_unclaimed'>,
  hasApprovedApplication: boolean
): ClaimRefusal | null {
  if (!application) return 'missing'
  if (!application.claim_vendor_id) return 'not_a_claim'
  if (application.claim_vendor_id !== vendor.id) return 'other_listing'
  if (application.status === 'approved' || application.vendor_id) return 'already_approved'
  if (application.status === 'rejected') return 'rejected'
  if (!vendor.is_unclaimed) return 'listing_taken'
  if (hasApprovedApplication) return 'listing_linked'
  return null
}

/**
 * Start of a listing made from an application: only what the applicant wrote. Everything else
 * stays empty so the operator has to fill it in or the API asks for it.
 */
export function applicationToVendorDraft(application: {
  business_name: string
  whatsapp: string
  stall_number: string
  category?: string | null
  description?: string | null
  hours_note?: string | null
}) {
  const { category, description, hours_note: hoursNote } = application
  return {
    name: application.business_name,
    whatsapp: application.whatsapp,
    address: application.stall_number,
    category: isVendorCategory(category) ? category : ('' as const),
    description: description ?? '',
    ...(hoursNote ? { hoursNote } : {}),
    products: [] as string[],
  }
}

const CLEARABLE_FIELDS = [
  'whatsapp',
  'phone',
  'contactEmail',
  'logoUrl',
  'stallLocation',
  'address',
  'latitude',
  'longitude',
  'hoursNote',
  'vipNotes',
] as const satisfies readonly (keyof CreateVendorPayload)[]

/**
 * Body of a PATCH from the edit form. An emptied field goes as null, because JSON drops
 * undefined and the old value would stay. isUnclaimed only travels when the operator changed
 * it: a form opened before a claim was approved must not undo that approval.
 */
export function vendorUpdateBody(payload: CreateVendorPayload, wasUnclaimed: boolean) {
  const { isUnclaimed, ...fields } = payload
  const cleared = Object.fromEntries(CLEARABLE_FIELDS.map((field) => [field, payload[field] ?? null]))
  return { ...fields, ...cleared, ...(isUnclaimed === wasUnclaimed ? {} : { isUnclaimed }) }
}

/** isUnclaimed and the Destacado fields are missing on purpose: they have rules of their own. */
const UPDATE_COLUMN = {
  name: 'name',
  slug: 'slug',
  category: 'category',
  description: 'description',
  whatsapp: 'whatsapp',
  phone: 'phone',
  contactEmail: 'contact_email',
  logoUrl: 'logo_url',
  stallLocation: 'stall_location',
  address: 'address',
  latitude: 'latitude',
  longitude: 'longitude',
  hoursNote: 'hours_note',
  products: 'products',
  paymentMethods: 'payment_methods',
  gallery: 'gallery',
  status: 'status',
} as const satisfies Partial<Record<keyof UpdateVendorInput, keyof VendorRow>>

/** Only the fields that came in the request; null clears the column. */
export function vendorUpdateColumns(update: UpdateVendorInput): Record<string, unknown> {
  const columns: Record<string, unknown> = {}
  for (const [field, column] of Object.entries(UPDATE_COLUMN)) {
    const value = update[field as keyof typeof UPDATE_COLUMN]
    if (value !== undefined) columns[column] = value
  }
  return columns
}

/**
 * Empty unless the operator really flips it, so saving a listing never touches its ownership.
 * Without a confirmed owner nobody keeps a login on it, or the next owner could not be invited.
 */
export function ownerConfirmationColumns(
  wasUnclaimed: boolean,
  isUnclaimed: boolean | undefined,
  now = new Date()
): { is_unclaimed?: boolean; claimed_at?: string | null; auth_user_id?: null } {
  if (isUnclaimed === undefined || isUnclaimed === wasUnclaimed) return {}
  if (isUnclaimed) return { is_unclaimed: true, claimed_at: null, auth_user_id: null }
  return { is_unclaimed: false, claimed_at: now.toISOString() }
}

export interface ListedDataSource {
  field: string
  url: string | null
  checkedOn: string | null
}

const SOURCE_FIELD_LABEL: Record<string, string> = {
  name: 'Nombre',
  address: 'Dirección',
  coordinates: 'Ubicación en el mapa',
  phone: 'Teléfono',
  whatsapp: 'WhatsApp',
  hours: 'Horario',
  products: 'Productos',
}

/** data_sources is free jsonb: keep what can be shown, and only http(s) links. */
export function listedDataSources(value: unknown): ListedDataSource[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const { field, url, checked_on: checkedOn } = (item ?? {}) as Record<string, unknown>
    if (typeof field !== 'string' || !field) return []
    return [
      {
        field: SOURCE_FIELD_LABEL[field] ?? field,
        url: typeof url === 'string' && isHttpUrl(url) ? url : null,
        checkedOn:
          typeof checkedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(checkedOn)
            ? checkedOn.split('-').reverse().join('/')
            : null,
      },
    ]
  })
}

function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}
