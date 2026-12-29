import { MERCADO_SEO } from './home'
import type { VendorCategory } from './categories'
import { vendorLocationLine } from './location'
import type { PublicVendorCard } from './schema'
import { mercadoAbsoluteUrl } from './public-url'
import { mercadoHomePath, mercadoInscriptionPath, mercadoVendorPath } from './paths'
import { mercadoStaticSrc } from './assets'
import { coverPhoto } from './photos'

const META_MAX = 155
const TITLE_MAX = 65

export const VENDOR_TITLE_HOOK: Record<VendorCategory, string> = {
  comida: 'Restaurante',
  verduras: 'Verduras frescas',
  frutas: 'Fruta fresca',
  carnes: 'Carnes frescas',
  granos: 'Granos',
  abarrotes: 'Abarrotes',
  ropa: 'Ropa',
  calzado: 'Calzado',
  artesanias: 'Artesanías',
  ferreteria: 'Ferretería',
  salud: 'Salud',
  belleza: 'Belleza y cuidado personal',
  hospedaje: 'Hotel',
  servicios: 'Servicios',
  otros: 'Negocio local',
}

export function clampMetaDescription(text: string, max = META_MAX) {
  const compact = text.replace(/\s+/g, ' ').trim()
  if (compact.length <= max) return compact
  const cut = compact.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  const words = lastSpace > 0 ? cut.slice(0, lastSpace) : cut.slice(0, max - 1)
  return `${words.replace(/[\s.,;:]+$/, '')}…`
}

export function mercadoHomeTitle() {
  return MERCADO_SEO.title
}

export function mercadoHomeDescription() {
  return clampMetaDescription(MERCADO_SEO.description)
}

/** Whole-word match that ignores accents and case. */
function mentions(text: string, phrase: string) {
  const words = (value: string) =>
    ` ${value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()} `
  return words(text).includes(words(phrase))
}

function vendorHook(category: VendorCategory) {
  return VENDOR_TITLE_HOOK[category] ?? 'Negocio local'
}

export function mercadoVendorTitle(vendor: Pick<PublicVendorCard, 'name' | 'category'>) {
  const hook = vendorHook(vendor.category)
  let title = vendor.name
  if (!mentions(vendor.name, hook)) title += `: ${hook}`
  if (!mentions(vendor.name, MERCADO_SEO.city)) title += ` en ${MERCADO_SEO.city}`
  const withSite = `${title} | ${MERCADO_SEO.name}`
  return withSite.length <= TITLE_MAX ? withSite : title
}

export function mercadoVendorDescription(
  vendor: Pick<PublicVendorCard, 'description' | 'category' | 'address' | 'stallLocation' | 'phone'>
) {
  const hook = vendorHook(vendor.category)
  const hasHook = mentions(vendor.description, hook)
  const hasCity = mentions(vendor.description, MERCADO_SEO.city)
  // In front, so that truncating a long description never drops them.
  const lead = hasCity ? (hasHook ? '' : `${hook}.`) : `${hasHook ? 'En' : `${hook} en`} ${MERCADO_SEO.city}.`
  let text = clampMetaDescription(`${lead} ${vendor.description}`)

  const location = vendorLocationLine(vendor)
  const extras = [location && `Dirección: ${location.replace(/\.$/, '')}.`, vendor.phone && `Tel. ${vendor.phone}.`]
  for (const extra of extras) {
    if (extra && !text.endsWith('…') && text.length + extra.length + 1 <= META_MAX) text += ` ${extra}`
  }
  return text
}

export function mercadoAssetUrl(path: string | null | undefined) {
  if (!path) return undefined
  return mercadoAbsoluteUrl(mercadoStaticSrc(path))
}

/** What WhatsApp and Facebook show for a listing: its own photo, its logo or the directory's photo. */
export function mercadoVendorShareImage(vendor: Pick<PublicVendorCard, 'name' | 'logoUrl' | 'gallery'>) {
  const own = coverPhoto(vendor)?.src ?? vendor.logoUrl
  return {
    url: mercadoAssetUrl(own ?? MERCADO_SEO.heroImage)!,
    alt: own ? vendor.name : MERCADO_SEO.name,
  }
}

export function mercadoHomeCanonical() {
  return mercadoAbsoluteUrl(mercadoHomePath())
}

export function mercadoInscriptionTitle() {
  return `Registra tu negocio gratis en Siguatepeque | ${MERCADO_SEO.name}`
}

export function mercadoInscriptionDescription() {
  return clampMetaDescription(
    'Registra gratis tu negocio de Siguatepeque y ten tu propia página con WhatsApp, dirección y horario. El Destacado cuesta L. 1,500 al año.'
  )
}

export function mercadoInscriptionCanonical() {
  return mercadoAbsoluteUrl(mercadoInscriptionPath())
}

export function mercadoVendorCanonical(slug: string) {
  return mercadoAbsoluteUrl(mercadoVendorPath(slug))
}
