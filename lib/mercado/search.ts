import { VENDOR_CATEGORY_LABEL } from './categories'
import { SAN_PABLO_MARKET } from './home'
import { vendorLocationLine } from './location'
import type { PublicVendorCard } from './schema'

/** People type "ferreteria" on a phone: accents and capitals never decide a match. */
function searchable(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/**
 * The San Pablo market has a page but is not a listing, so searchVendors never finds it.
 * Partial words count from the fourth letter: results change while people type.
 */
export function isSanPabloMarketSearch(query: string): boolean {
  const needle = searchable(query.trim()).replace(/\s+/g, ' ')
  if (/\bmercado\b|\bsan pablo\b/.test(needle)) return true
  return needle.length >= 4 && searchable(SAN_PABLO_MARKET.name).includes(needle)
}

export function searchVendors(vendors: PublicVendorCard[], query: string): PublicVendorCard[] {
  const needle = searchable(query.trim())
  if (!needle) return vendors
  return vendors.filter((vendor) =>
    searchable(
      [
        vendor.name,
        vendor.description,
        VENDOR_CATEGORY_LABEL[vendor.category],
        vendorLocationLine(vendor) ?? '',
        ...vendor.products,
      ].join(' ')
    ).includes(needle)
  )
}
