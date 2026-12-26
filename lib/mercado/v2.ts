/**
 * Copy y datos de la página del Mercado Municipal San Pablo dentro del directorio.
 * Visita física al mercado. Sin puestos nombrados ni CTA de WhatsApp; los dueños de puestos tienen su
 * invitación a registrarse al final.
 */

import { MERCADO_GEO, MERCADO_SEO, SAN_PABLO_MARKET } from './home'
import { MERCADO_MARKET_HOURS } from './market-hours'
import { mercadoV2HomePath } from './paths'
import { mercadoAbsoluteUrl } from './public-url'
import { mercadoStaticSrc } from './assets'

export const MERCADO_V2_SEO = {
  name: SAN_PABLO_MARKET.name,
  title: `Mercado San Pablo en Siguatepeque: horario y mapa | ${MERCADO_SEO.shortName}`,
  description:
    'Horario, áreas y cómo llegar al Mercado Municipal San Pablo de Siguatepeque: comedores, frutas, verduras, carnes, abarrotes y ropa.',
  heroLead:
    'Comida caliente, verdura fresca y el mandado de la semana, a 100 metros de la Plaza la Amistad.',
  heroImage: MERCADO_SEO.heroImage,
} as const

export const MERCADO_V2_COPY = {
  h1: 'Mercado Municipal San Pablo',
  heroDisplay: 'El corazón comercial de Siguatepeque',
  enterCta: 'Mira qué hay',
  findTitle: 'Lo que encontrarás',
  findBody:
    'Cada área tiene varios puestos. Lo que ves aquí es una muestra: los productos cambian según el día.',
  visitTitle: 'Cómo llegar',
  visitBody: 'Está a 100 metros de la Plaza la Amistad, junto al Escenario al Aire Libre.',
  hoursTitle: 'Horario',
  hoursCompact: 'Lun–Sáb 5–4 · Dom 6–12',
  benefitsTitle: 'Por qué venir al mercado',
  searchTitle: '¿Qué quieres encontrar?',
  searchPlaceholder: 'Ej. sopa, tomate, carne',
  searchHint: 'Te decimos en qué pasillo o área está. La compra la haces en el mercado.',
  areaCta: 'Cómo llegar',
  catalogClear: 'Ver todo el mercado',
  mapsCta: 'Abrir en Google Maps',
  hoursCta: 'Ver horario',
  stallTitle: '¿Tienes un puesto en el mercado?',
  stallBody: `Crea gratis la página de tu negocio en ${MERCADO_SEO.shortName}, con fotos, WhatsApp y el pasillo donde estás. No necesitas crear una cuenta.`,
  stallCta: 'Registra tu negocio gratis',
  cityTitle: '¿Buscas otro negocio?',
  cityBody: `En ${MERCADO_SEO.shortName} encuentras más negocios de Siguatepeque y los contactas directo.`,
  cityCta: 'Ver negocios de Siguatepeque',
} as const

export const MERCADO_V2_STORY = {
  kicker: 'Desde temprano',
  body:
    'Temprano ya huele a caldo, a culantro recién cortado y a carbón. Vienes por el almuerzo, la verdura y el mandado, y lo haces en una sola vuelta.',
  photos: [
    {
      src: '/mercado/verduras-dona-marta-mesa.png',
      alt: 'Tomate, chile y culantro frescos en el Mercado San Pablo',
    },
    {
      src: '/mercado/comedor-el-patio-plato.png',
      alt: 'Caldo y tortillas en el área de comedores del mercado',
    },
  ],
} as const

export type MercadoV2AreaId =
  | 'comedores'
  | 'frutas-verduras'
  | 'carniceria'
  | 'abarrotes'
  | 'ropa'

export interface MercadoV2Area {
  id: MercadoV2AreaId
  title: string
  aisle: string
  description: string
  image: string
  imageAlt: string
  cta: string
  schemaType: 'FoodEstablishment' | 'GroceryStore' | 'ButcherShop' | 'ClothingStore'
}

export const MERCADO_V2_AREAS: MercadoV2Area[] = [
  {
    id: 'comedores',
    title: 'Área de Comedores',
    aisle: 'Pasillo 1',
    description:
      'Caldo del día, tortillas al comal y comida corrida. Te sientas y comes ahí mismo.',
    image: '/mercado/comedor-el-patio-plato.png',
    imageAlt: 'Caldo y tortillas en el área de comedores del Mercado San Pablo',
    cta: 'Descubre nuestra gastronomía',
    schemaType: 'FoodEstablishment',
  },
  {
    id: 'frutas-verduras',
    title: 'Frutas y Verduras',
    aisle: 'Pasillo de verduras y frutas',
    description:
      'Tomate, chile, culantro, piña y banano. Llega temprano para escoger mejor.',
    image: '/mercado/verduras-dona-marta-mesa.png',
    imageAlt: 'Mesa de verduras frescas en el Mercado Municipal San Pablo',
    cta: 'Ver ubicación del área',
    schemaType: 'GroceryStore',
  },
  {
    id: 'carniceria',
    title: 'Carnicería',
    aisle: 'Ala de carnes',
    description:
      'Res, cerdo y pollo para la olla o la parrilla. Pide el corte que necesitas.',
    image: '/mercado/carniceria-la-esquina-cortes.png',
    imageAlt: 'Cortes frescos de res, cerdo y pollo en la carnicería del mercado',
    cta: 'Ver ubicación del área',
    schemaType: 'ButcherShop',
  },
  {
    id: 'abarrotes',
    title: 'Abarrotes',
    aisle: 'Pasillo 4',
    description:
      'Frijol, arroz, aceite y azúcar: el mandado seco de la semana o del mes.',
    image: '/mercado/abarrotes-el-ahorro-anaquel.png',
    imageAlt: 'Anaquel de granos, aceite y abarrotes en el Mercado San Pablo',
    cta: 'Ver ubicación del área',
    schemaType: 'GroceryStore',
  },
  {
    id: 'ropa',
    title: 'Ropa y telas',
    aisle: 'Pasillo central',
    description:
      'Ropa de diario, uniformes y tela por yarda.',
    image: '/mercado/ropa-pasillo-central-tela.png',
    imageAlt: 'Telas y ropa de diario en el pasillo central del mercado',
    cta: 'Ver ubicación del área',
    schemaType: 'ClothingStore',
  },
]

export const MERCADO_V2_SEARCH_HINTS = [
  {
    needles: ['sop', 'sopa', 'mondongo', 'cald', 'caldo', 'almuerzo', 'comida', 'tortilla'],
    label: 'Sopa, caldo y comida corrida · Pasillo 1, Área de Comedores',
    areaId: 'comedores' as const,
  },
  {
    needles: ['tom', 'tomate', 'culantro', 'chile', 'verdura', 'papa', 'cebolla'],
    label: 'Verdura del día · Pasillo de verduras',
    areaId: 'frutas-verduras' as const,
  },
  {
    needles: ['piña', 'pina', 'banano', 'sandia', 'sandía', 'fruta', 'mango', 'naranja'],
    label: 'Fruta fresca · Pasillo de frutas',
    areaId: 'frutas-verduras' as const,
  },
  {
    needles: ['carne', 'carnita', 'asada', 'lomo', 'cerdo', 'pollo', 'res'],
    label: 'Cortes del día · Ala de carnes',
    areaId: 'carniceria' as const,
  },
  {
    needles: ['frijol', 'arroz', 'aceite', 'azucar', 'azúcar', 'detergente', 'abarrotes', 'mandado'],
    label: 'Mandado seco · Pasillo 4, Abarrotes',
    areaId: 'abarrotes' as const,
  },
  {
    needles: ['ropa', 'tela', 'uniforme', 'camisa', 'pantalon', 'pantalón'],
    label: 'Ropa y telas · Pasillo central',
    areaId: 'ropa' as const,
  },
] as const

export interface MercadoV2Benefit {
  title: string
  body: string
  mark: string
}

export const MERCADO_V2_BENEFITS: MercadoV2Benefit[] = [
  {
    title: 'Comparas antes de comprar',
    body: 'Hay varios puestos en cada área. Miras, preguntas el precio y eliges.',
    mark: '01',
  },
  {
    title: 'Un viaje, varias compras',
    body: 'Comida, verdura, carne, abarrotes y ropa bajo el mismo techo.',
    mark: '02',
  },
  {
    title: 'Compras a gente de aquí',
    body: 'Le compras directo a quien atiende el puesto.',
    mark: '03',
  },
]

export function mercadoV2SearchHints(query: string) {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return []
  return MERCADO_V2_SEARCH_HINTS.filter((hint) =>
    hint.needles.some(
      (token) => token.startsWith(needle) || needle.startsWith(token) || token.includes(needle)
    )
  ).slice(0, 4)
}

export function mercadoV2AreasMatching(query: string): MercadoV2Area[] {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return [...MERCADO_V2_AREAS]
  const ids = new Set(
    MERCADO_V2_SEARCH_HINTS.filter((hint) =>
      hint.needles.some(
        (token) => token.startsWith(needle) || needle.startsWith(token) || token.includes(needle)
      )
    ).map((hint) => hint.areaId)
  )
  if (ids.size > 0) return MERCADO_V2_AREAS.filter((area) => ids.has(area.id))
  return MERCADO_V2_AREAS.filter((area) => {
    const haystack = `${area.title} ${area.aisle}`.toLowerCase()
    return haystack.includes(needle)
  })
}

export function mercadoV2HomeCanonical() {
  return mercadoAbsoluteUrl(mercadoV2HomePath())
}

function padClock(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function mercadoV2JsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ShoppingCenter',
    '@id': `${mercadoV2HomeCanonical()}#mercado`,
    name: SAN_PABLO_MARKET.name,
    description: MERCADO_V2_SEO.description,
    url: mercadoV2HomeCanonical(),
    image: mercadoAbsoluteUrl(mercadoStaticSrc(MERCADO_V2_SEO.heroImage)),
    address: {
      '@type': 'PostalAddress',
      streetAddress: SAN_PABLO_MARKET.streetAddress,
      addressLocality: MERCADO_SEO.city,
      addressRegion: MERCADO_SEO.region,
      addressCountry: MERCADO_SEO.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: MERCADO_GEO.latitude,
      longitude: MERCADO_GEO.longitude,
    },
    hasMap: MERCADO_GEO.mapsUrl,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: padClock(MERCADO_MARKET_HOURS.weekday.openMin),
        closes: padClock(MERCADO_MARKET_HOURS.weekday.closeMin),
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Saturday',
        opens: padClock(MERCADO_MARKET_HOURS.saturday.openMin),
        closes: padClock(MERCADO_MARKET_HOURS.saturday.closeMin),
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Sunday',
        opens: padClock(MERCADO_MARKET_HOURS.sunday.openMin),
        closes: padClock(MERCADO_MARKET_HOURS.sunday.closeMin),
      },
    ],
    containsPlace: MERCADO_V2_AREAS.map((area) => ({
      '@type': area.schemaType,
      name: area.title,
      description: area.description,
    })),
  }
}

export function serializeMercadoV2JsonLd() {
  return JSON.stringify(mercadoV2JsonLd()).replace(/</g, '\\u003c')
}

export function mercadoV2SitemapEntry() {
  return {
    loc: mercadoV2HomePath(),
    changefreq: 'weekly' as const,
    priority: 0.8,
    lastmod: new Date().toISOString().split('T')[0],
  }
}
