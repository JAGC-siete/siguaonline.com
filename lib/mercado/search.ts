import { VENDOR_CATEGORY_LABEL } from './categories'
import { vendorLocationLine } from './location'
import type { PublicVendorCard } from './schema'

/** People type "ferreteria" on a phone: accents and capitals never decide a match. */
function searchable(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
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
