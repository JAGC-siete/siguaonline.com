import { SAN_PABLO_MARKET } from './home'
import type { PublicVendorCard } from './schema'

type Located = Pick<PublicVendorCard, 'address' | 'stallLocation'>

/** A stall only exists inside the market; every other business carries an address instead. */
export function isInSanPabloMarket(vendor: Pick<Located, 'stallLocation'>): boolean {
  return Boolean(vendor.stallLocation)
}

/** Where to find the business, in one line. null when we do not know. */
export function vendorLocationLine(vendor: Located): string | null {
  if (vendor.stallLocation) return `${SAN_PABLO_MARKET.shortName}, ${vendor.stallLocation}`
  return vendor.address
}
