/**
 * A Sigua Online listing drafted from a Webycitas client's published page.
 * Only what the page already shows the public is copied: never the lead's own email, phone or name.
 * Pure on purpose: the API reads the site, this decides what goes in the form.
 */

import type { VendorCategory } from './categories'
import {
  vendorAddressSchema,
  vendorDescriptionSchema,
  vendorHoursNoteSchema,
  vendorLogoUrlSchema,
  vendorNameSchema,
  vendorPhoneSchema,
  vendorWhatsappSchema,
} from './schema'

/** Closest directory category for each Webycitas rubro. Missing = the operator picks one. */
const RUBRO_CATEGORY: Partial<Record<string, VendorCategory>> = {
  perfumeria: 'belleza',
  salon: 'belleza',
  barberia: 'belleza',
  spa: 'belleza',
  clinica: 'salud',
  ferreteria: 'ferreteria',
  mercadito: 'abarrotes',
  supermercado: 'abarrotes',
  cafeteria: 'comida',
}

export function categoryForRubro(rubro: string | null | undefined): VendorCategory | '' {
  return (rubro && RUBRO_CATEGORY[rubro]) || ''
}

/** The parts of a published page this needs. Everything is optional: pages differ a lot. */
export type PublishedSiteSource = {
  business?: {
    name?: unknown
    tagline?: unknown
    whatsapp?: unknown
    phone?: unknown
    address?: unknown
    logoUrl?: unknown
  }
  blocks?: unknown
}

export type SiteListingDraft = {
  name: string
  category: VendorCategory | ''
  description: string
  whatsapp: string
  phone: string
  logoUrl: string
  address: string
  hoursNote: string
}

/** The value if the listing form would accept it, '' otherwise: the operator fills what is left. */
function accepted(schema: { safeParse: (value: unknown) => { success: boolean } }, value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed && schema.safeParse(trimmed).success ? trimmed : ''
}

function blocksOf(content: PublishedSiteSource): Record<string, unknown>[] {
  if (!Array.isArray(content.blocks)) return []
  return content.blocks.filter((block): block is Record<string, unknown> => Boolean(block) && typeof block === 'object')
}

/** "Lun a vie: 8 a 5, Sáb: 8 a 12" from the page's hours block, if it fits the listing's 80 characters. */
function hoursNoteFrom(blocks: Record<string, unknown>[]): string {
  const hours = blocks.find((block) => block.kind === 'hours')
  if (!hours || !Array.isArray(hours.rows)) return ''
  const text = hours.rows
    .map((row) => {
      if (!row || typeof row !== 'object') return ''
      const { label, value } = row as { label?: unknown; value?: unknown }
      return typeof label === 'string' && typeof value === 'string' ? `${label.trim()}: ${value.trim()}` : ''
    })
    .filter(Boolean)
    .join(', ')
  return accepted(vendorHoursNoteSchema, text)
}

function descriptionFrom(content: PublishedSiteSource, blocks: Record<string, unknown>[]): string {
  const tagline = accepted(vendorDescriptionSchema, content.business?.tagline)
  if (tagline) return tagline
  const hero = blocks.find((block) => block.kind === 'hero')
  return accepted(vendorDescriptionSchema, hero?.subheadline)
}

export function siteToListingDraft(content: PublishedSiteSource, rubro: string | null | undefined): SiteListingDraft {
  const business = content.business ?? {}
  const blocks = blocksOf(content)
  const whatsapp = accepted(vendorWhatsappSchema, business.whatsapp)
  const phone = accepted(vendorPhoneSchema, business.phone)
  return {
    name: accepted(vendorNameSchema, business.name),
    category: categoryForRubro(rubro),
    description: descriptionFrom(content, blocks),
    whatsapp,
    // Same number twice would show two buttons that do the same thing.
    phone: phone && phone.replace(/\D/g, '') !== whatsapp.replace(/\D/g, '') ? phone : '',
    // Only https: a path like /logo.png belongs to the Webycitas host, not to Sigua Online.
    logoUrl: typeof business.logoUrl === 'string' && business.logoUrl.trim().startsWith('https://')
      ? accepted(vendorLogoUrlSchema, business.logoUrl)
      : '',
    address: accepted(vendorAddressSchema, business.address),
    hoursNote: hoursNoteFrom(blocks),
  }
}

/** The public link stored on the listing. Only https, so a dev server never writes a localhost link. */
export function listingWebsiteUrl(publicUrl: string): string | null {
  return /^https:\/\/\S+$/.test(publicUrl) && publicUrl.length <= 300 ? publicUrl : null
}

/** What "Traer datos de su página" copies into a listing: what the page has, never the category. */
export function siteDraftPatch(draft: SiteListingDraft): Partial<Omit<SiteListingDraft, 'category'>> {
  const patch: Partial<Omit<SiteListingDraft, 'category'>> = {}
  for (const key of ['name', 'description', 'whatsapp', 'phone', 'logoUrl', 'address', 'hoursNote'] as const) {
    if (draft[key]) patch[key] = draft[key]
  }
  return patch
}

export const SITE_SEARCH_LIMIT = 20

export type SiteSearchResult = { id: string; title: string; slug: string }

/** The operator's words as a literal ilike pattern: % and _ would otherwise match anything. */
export function siteSearchPattern(query: unknown): string {
  const text = typeof query === 'string' ? query.trim().slice(0, 60) : ''
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}
