import { vendorOfferType } from './buy-flow'
import { hasCategoryPage, VENDOR_CATEGORY_LABEL, type VendorCategory } from './categories'
import { MERCADO_GEO, MERCADO_SEO, SAN_PABLO_MARKET } from './home'
import { isInSanPabloMarket } from './location'
import { mercadoHomeCanonical, mercadoVendorCanonical, mercadoAssetUrl } from './meta'
import { mercadoCategoryPath, mercadoV2HomePath } from './paths'
import { VENDOR_PAYMENT_METHOD_LABEL } from './payments'
import { mercadoAbsoluteUrl } from './public-url'
import { parseOpeningWindows } from './stall-status'
import { vendorWhatsAppDigits } from './whatsapp'
import type { PublicVendorCard } from './schema'

const SCHEMA_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export function vendorSchemaType(category: VendorCategory) {
  switch (category) {
    case 'comida':
      return 'Restaurant'
    case 'ferreteria':
      return 'HardwareStore'
    case 'hospedaje':
      return 'Hotel'
    case 'belleza':
      // Not BeautySalon: the category also holds perfume and cosmetics shops.
      return 'HealthAndBeautyBusiness'
    case 'salud':
      return 'MedicalBusiness'
    case 'verduras':
    case 'frutas':
    case 'granos':
    case 'abarrotes':
      return 'GroceryStore'
    case 'ropa':
      return 'ClothingStore'
    case 'calzado':
      return 'ShoeStore'
    case 'artesanias':
      return 'Store'
    default:
      return 'LocalBusiness'
  }
}

function padClock(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function openingHoursSpecification(hoursNote: string | null) {
  return parseOpeningWindows(hoursNote)?.map((window) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: window.days.map((day) => SCHEMA_WEEKDAYS[(day + 6) % 7]!),
    opens: padClock(window.startMin),
    // Google reads 00:00–23:59 as "open 24 hours".
    closes: window.endMin === 1440 ? '23:59' : padClock(window.endMin),
  }))
}

export function schemaTelephone(whatsapp: string | null) {
  if (!whatsapp) return undefined
  const digits = vendorWhatsAppDigits(whatsapp)
  if (digits.length === 8) return `+504${digits}`
  if (digits.startsWith('504') && digits.length >= 11) return `+${digits}`
  if (digits.length >= 8) return `+${digits}`
  return undefined
}

/** @id del ShoppingCenter que publica la página del Mercado San Pablo (lib/mercado/v2.ts). */
export function mercadoPlaceId() {
  return `${mercadoAbsoluteUrl(mercadoV2HomePath())}#mercado`
}

export function vendorPlaceId(slug: string) {
  return `${mercadoVendorCanonical(slug)}#negocio`
}

/** La home es el directorio de la ciudad: WebSite + lista de negocios, no un ShoppingCenter. */
export function mercadoDirectoryJsonLd(vendors: PublicVendorCard[]) {
  const home = mercadoHomeCanonical()
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${home}#sitio`,
        name: MERCADO_SEO.name,
        description: MERCADO_SEO.description,
        url: home,
        inLanguage: 'es-HN',
        image: mercadoAssetUrl(MERCADO_SEO.heroImage),
      },
      {
        '@type': 'ItemList',
        '@id': `${home}#negocios`,
        name: `Negocios de ${MERCADO_SEO.city}`,
        itemListElement: vendors.map((vendor, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: vendor.name,
          url: mercadoVendorCanonical(vendor.slug),
        })),
      },
    ],
  }
}

export function mapsSearchUrl(latitude: number, longitude: number) {
  return `https://www.google.com/maps/search/?api=1&query=${latitude}%2C${longitude}`
}

export function mercadoVendorJsonLd(vendor: PublicVendorCard) {
  const category = vendor.category
  const telephone = schemaTelephone(vendor.phone ?? vendor.whatsapp)
  const photos = vendor.gallery.map((photo) => mercadoAssetUrl(photo.src))
  const image = photos.length ? photos : mercadoAssetUrl(vendor.logoUrl)
  const hours = openingHoursSpecification(vendor.hoursNote)
  const inMarket = isInSanPabloMarket(vendor)
  const streetAddress = inMarket ? `${SAN_PABLO_MARKET.name}, ${vendor.stallLocation}` : vendor.address
  const ownGeo =
    vendor.latitude !== null && vendor.longitude !== null
      ? { latitude: vendor.latitude, longitude: vendor.longitude }
      : null
  const geo = ownGeo ?? (inMarket ? { latitude: MERCADO_GEO.latitude, longitude: MERCADO_GEO.longitude } : null)
  const hasMap = ownGeo
    ? mapsSearchUrl(ownGeo.latitude, ownGeo.longitude)
    : inMarket
      ? MERCADO_GEO.mapsUrl
      : null
  const offered = vendorOfferType(category)

  return {
    '@context': 'https://schema.org',
    '@type': vendorSchemaType(category),
    '@id': vendorPlaceId(vendor.slug),
    name: vendor.name,
    description: vendor.description,
    url: mercadoVendorCanonical(vendor.slug),
    ...(image ? { image } : {}),
    ...(telephone ? { telephone } : {}),
    address: {
      '@type': 'PostalAddress',
      ...(streetAddress ? { streetAddress } : {}),
      addressLocality: MERCADO_SEO.city,
      addressRegion: MERCADO_SEO.region,
      addressCountry: MERCADO_SEO.country,
    },
    ...(geo ? { geo: { '@type': 'GeoCoordinates', ...geo } } : {}),
    ...(hasMap ? { hasMap } : {}),
    ...(hours ? { openingHoursSpecification: hours } : {}),
    ...(vendor.products.length
      ? {
          makesOffer: vendor.products.map((name) => ({
            '@type': 'Offer',
            itemOffered: { '@type': offered, name },
          })),
        }
      : {}),
    ...(vendor.paymentMethods.length
      ? {
          paymentAccepted: vendor.paymentMethods
            .map((method) => VENDOR_PAYMENT_METHOD_LABEL[method])
            .join(', '),
        }
      : {}),
    ...(inMarket
      ? {
          containedInPlace: {
            '@type': 'ShoppingCenter',
            '@id': mercadoPlaceId(),
            name: SAN_PABLO_MARKET.name,
            url: mercadoAbsoluteUrl(mercadoV2HomePath()),
          },
        }
      : {}),
    areaServed: {
      '@type': 'City',
      name: MERCADO_SEO.city,
    },
  }
}

export function mercadoVendorBreadcrumbJsonLd(vendor: PublicVendorCard) {
  const category = vendor.category
  const trail = [
    { name: MERCADO_SEO.name, item: mercadoHomeCanonical() },
    ...(hasCategoryPage(category)
      ? [{ name: VENDOR_CATEGORY_LABEL[category], item: mercadoAbsoluteUrl(mercadoCategoryPath(category)) }]
      : []),
    { name: vendor.name, item: mercadoVendorCanonical(vendor.slug) },
  ]
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
  }
}

export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
