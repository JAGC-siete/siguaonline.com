/**
 * Mapeo fila DB ↔ PublicVendorCard y lecturas públicas del directorio.
 * Pickup only: sin carrito ni stock.
 * Lecturas públicas → anon client (RLS). Escrituras admin → createAdminClient.
 */

import { createAdminClient } from '../supabase/admin'
import { logger } from '../logger'
import {
  VENDORS_TABLE,
  VENDOR_PAYMENT_METHODS,
  type PublicVendorCard,
  type VendorPaymentMethod,
  type VendorStatus,
} from './schema'
import type { VendorCategory } from './categories'
import { isVendorCategory } from './categories'
import { createPublicMercadoClient } from './public-client'
import type { SitemapVendor } from './sitemap'

export type VendorRow = {
  id: string
  application_id?: string | null
  name: string
  slug: string
  description: string
  category: string
  whatsapp: string | null
  phone: string | null
  status: VendorStatus
  logo_url: string | null
  stall_location: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  hours_note: string | null
  contact_email?: string | null
  auth_user_id?: string | null
  claimed_at?: string | null
  featured: boolean
  is_unclaimed: boolean
  /** Operator only: [{field, url, checked_on}]. anon has no GRANT on it. */
  data_sources?: unknown
  vip_expires_at?: string | null
  vip_notes?: string | null
  products: string[] | null
  payment_methods: string[] | null
  gallery: unknown
  created_at?: string
  updated_at?: string
}

/** Columnas permitidas al rol anon (GRANT). Sin application_id / company_id. */
export const VENDOR_ANON_COLUMNS =
  'id, name, slug, description, category, whatsapp, phone, status, logo_url, stall_location, address, latitude, longitude, hours_note, featured, is_unclaimed, products, payment_methods, gallery, created_at, updated_at'

export const VENDOR_PUBLIC_COLUMNS = VENDOR_ANON_COLUMNS

export const VENDOR_ADMIN_COLUMNS =
  'id, application_id, name, slug, description, category, whatsapp, phone, status, logo_url, stall_location, address, latitude, longitude, hours_note, contact_email, auth_user_id, claimed_at, featured, is_unclaimed, data_sources, vip_expires_at, vip_notes, products, payment_methods, gallery, created_at, updated_at'

export const MERCADO_ISR_REVALIDATE_SECONDS = 60

function parseGallery(value: unknown): PublicVendorCard['gallery'] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const src = (item as { src?: unknown }).src
      const alt = (item as { alt?: unknown }).alt
      if (typeof src !== 'string' || typeof alt !== 'string') return null
      return { src, alt }
    })
    .filter((item): item is { src: string; alt: string } => Boolean(item))
    .slice(0, 4)
}

function parsePaymentMethods(value: string[] | null): VendorPaymentMethod[] {
  const allowed = new Set<string>(VENDOR_PAYMENT_METHODS)
  return (value ?? []).filter((item): item is VendorPaymentMethod => allowed.has(item))
}

export function vendorRowToPublicCard(row: VendorRow): PublicVendorCard | null {
  if (!isVendorCategory(row.category)) return null
  const products = (row.products ?? []).map((p) => p.trim()).filter(Boolean).slice(0, 5)
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    whatsapp: row.whatsapp,
    phone: row.phone,
    logoUrl: row.logo_url,
    stallLocation: row.stall_location,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    hoursNote: row.hours_note,
    products,
    paymentMethods: parsePaymentMethods(row.payment_methods),
    gallery: parseGallery(row.gallery),
    featured: Boolean(row.featured),
    isUnclaimed: Boolean(row.is_unclaimed),
  }
}

export function sortVendorsForDirectory(vendors: PublicVendorCard[]): PublicVendorCard[] {
  return [...vendors].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    return a.name.localeCompare(b.name, 'es')
  })
}

export async function countActiveVendorsFromDb(): Promise<number> {
  try {
    const supabase = createPublicMercadoClient()
    const { count, error } = await supabase
      .from(VENDORS_TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')

    if (error) {
      logger.error('mercado: countActiveVendorsFromDb', { error: error.message })
      return 0
    }
    return count ?? 0
  } catch (error) {
    logger.error('mercado: countActiveVendorsFromDb crash', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return 0
  }
}

/**
 * A failed read must not look like "no businesses": once online, throwing makes Next keep the last
 * good page (ISR), while an empty list or a 404 would tell Google that the listings are gone.
 * A build with a database fails too, so the previous deploy stays up; one without it (no env) goes on.
 */
function handlePublicReadError(where: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error)
  logger.error(`mercado: ${where}`, { error: message })
  const buildsWithoutDatabase =
    process.env.NEXT_PHASE === 'phase-production-build' && !process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!buildsWithoutDatabase) throw new Error(`mercado: ${where}: ${message}`)
}

export async function listActiveVendorsFromDb(): Promise<PublicVendorCard[]> {
  try {
    const supabase = createPublicMercadoClient()
    const { data, error } = await supabase
      .from(VENDORS_TABLE)
      .select(VENDOR_ANON_COLUMNS)
      .eq('status', 'active')
      .order('featured', { ascending: false })
      .order('name', { ascending: true })

    if (error) throw new Error(error.message)

    return sortVendorsForDirectory(
      (data as VendorRow[] | null ?? [])
        .map(vendorRowToPublicCard)
        .filter((v): v is PublicVendorCard => Boolean(v))
    )
  } catch (error) {
    handlePublicReadError('listActiveVendorsFromDb', error)
    return []
  }
}

export async function listActiveVendorSlugsFromDb(): Promise<string[]> {
  try {
    const supabase = createPublicMercadoClient()
    const { data, error } = await supabase
      .from(VENDORS_TABLE)
      .select('slug')
      .eq('status', 'active')
      .order('slug', { ascending: true })

    if (error) {
      logger.error('mercado: listActiveVendorSlugsFromDb', { error: error.message })
      return []
    }
    return (data ?? [])
      .map((row) => (typeof row.slug === 'string' ? row.slug : ''))
      .filter(Boolean)
  } catch (error) {
    logger.error('mercado: listActiveVendorSlugsFromDb crash', {
      error: error instanceof Error ? error.message : 'unknown',
    })
    return []
  }
}

/** Throws on a database error: an empty sitemap would tell Google every listing is gone. */
export async function listSitemapVendors(): Promise<SitemapVendor[]> {
  const { data, error } = await createPublicMercadoClient()
    .from(VENDORS_TABLE)
    .select('slug, category, updated_at')
    .eq('status', 'active')
    .order('slug', { ascending: true })

  if (error) throw new Error(`sitemap vendors: ${error.message}`)
  return (data ?? []).flatMap((row) =>
    isVendorCategory(row.category)
      ? [{ slug: String(row.slug), category: row.category, updatedAt: (row.updated_at as string | null) ?? null }]
      : []
  )
}

export async function findActiveVendorFromDb(slug: string): Promise<PublicVendorCard | null> {
  try {
    const supabase = createPublicMercadoClient()
    const { data, error } = await supabase
      .from(VENDORS_TABLE)
      .select(VENDOR_ANON_COLUMNS)
      .eq('slug', slug.toLowerCase().trim())
      .eq('status', 'active')
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data ? vendorRowToPublicCard(data as VendorRow) : null
  } catch (error) {
    handlePublicReadError('findActiveVendorFromDb', error)
    return null
  }
}

/** Solo fichas reales. Sin filas, la página pinta el estado vacío (no hay datos de ejemplo). */
export async function resolvePublicVendors(category?: VendorCategory | null): Promise<{
  vendors: PublicVendorCard[]
}> {
  const fromDb = await listActiveVendorsFromDb()
  const filtered = category ? fromDb.filter((v) => v.category === category) : fromDb
  return { vendors: filtered }
}

export async function resolvePublicVendor(slug: string): Promise<{
  vendor: PublicVendorCard | null
}> {
  return { vendor: await findActiveVendorFromDb(slug) }
}

export function publicCardToInsert(payload: {
  name: string
  slug: string
  description: string
  category: VendorCategory
  whatsapp?: string | null
  phone?: string | null
  contactEmail?: string | null
  logoUrl?: string | null
  stallLocation?: string | null
  address?: string | null
  latitude?: number | null
  longitude?: number | null
  hoursNote?: string | null
  products: string[]
  paymentMethods: VendorPaymentMethod[]
  gallery: PublicVendorCard['gallery']
  status: VendorStatus
  featured: boolean
  isUnclaimed?: boolean
  vipExpiresAt?: string | null
  vipNotes?: string | null
  applicationId?: string | null
  userId?: string | null
}) {
  return {
    name: payload.name,
    slug: payload.slug,
    description: payload.description,
    category: payload.category,
    whatsapp: payload.whatsapp ?? null,
    phone: payload.phone ?? null,
    contact_email: payload.contactEmail
      ? payload.contactEmail.trim().toLowerCase()
      : null,
    logo_url: payload.logoUrl ?? null,
    stall_location: payload.stallLocation ?? null,
    address: payload.address ?? null,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
    hours_note: payload.hoursNote ?? null,
    products: payload.products,
    payment_methods: payload.paymentMethods,
    gallery: payload.gallery,
    status: payload.status,
    featured: payload.featured,
    is_unclaimed: payload.isUnclaimed ?? false,
    vip_expires_at: payload.featured ? payload.vipExpiresAt ?? null : null,
    vip_notes: payload.vipNotes?.trim() ? payload.vipNotes.trim().slice(0, 500) : null,
    application_id: payload.applicationId ?? null,
    created_by: payload.userId ?? null,
    updated_by: payload.userId ?? null,
  }
}

/** Admin list still uses service role (needs application_id). */
export function createMercadoAdminClient() {
  return createAdminClient()
}

