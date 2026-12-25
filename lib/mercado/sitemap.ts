import { VENDOR_CATEGORIES_WITH_PAGE, type VendorCategory } from './categories'
import {
  mercadoCategoryPath,
  mercadoHomePath,
  mercadoInscriptionPath,
  mercadoV2HomePath,
  mercadoVendorPath,
} from './paths'
import { mercadoAbsoluteUrl } from './public-url'

export interface SitemapVendor {
  slug: string
  category: VendorCategory
  updatedAt: string | null
}

export interface SitemapEntry {
  loc: string
  /** ISO timestamp of a real change. Missing when we do not have one: Google ignores a lastmod that is always "today". */
  lastmod?: string
}

function latest(vendors: SitemapVendor[]): string | undefined {
  return vendors.reduce<string | undefined>((max, vendor) => {
    if (!vendor.updatedAt) return max
    const iso = new Date(vendor.updatedAt).toISOString()
    return !max || iso > max ? iso : max
  }, undefined)
}

function entry(path: string, lastmod?: string): SitemapEntry {
  return { loc: mercadoAbsoluteUrl(path), ...(lastmod ? { lastmod } : {}) }
}

/** Every indexable URL of the directory. Categories without an active business stay out. */
export function directorySitemapEntries(vendors: SitemapVendor[]): SitemapEntry[] {
  const categories = VENDOR_CATEGORIES_WITH_PAGE.flatMap((category) => {
    const listed = vendors.filter((vendor) => vendor.category === category)
    return listed.length > 0 ? [entry(mercadoCategoryPath(category), latest(listed))] : []
  })

  return [
    entry(mercadoHomePath(), latest(vendors)),
    entry(mercadoInscriptionPath()),
    entry(mercadoV2HomePath()),
    ...categories,
    ...vendors.map((vendor) => entry(mercadoVendorPath(vendor.slug), latest([vendor]))),
  ]
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function sitemapXml(entries: SitemapEntry[]): string {
  const urls = entries.map(
    ({ loc, lastmod }) =>
      `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}
