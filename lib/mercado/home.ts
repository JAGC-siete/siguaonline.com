import { canonicalHostname } from '../hosts'

/** Marca del sitio. Todo el copy público lee el nombre y el dominio de aquí. */
export const MERCADO_SEO = {
  name: 'Sigua Online',
  /** The address people can open today: it follows NEXT_PUBLIC_MERCADO_SITE_URL. */
  domain: canonicalHostname() ?? 'sigua-online.com',
  title: 'Negocios en Siguatepeque | Sigua Online',
  description:
    'Encuentra negocios de Siguatepeque y contáctalos directo por WhatsApp o teléfono: comida, ferreterías, salud, hoteles y más. Sin intermediarios.',
  city: 'Siguatepeque',
  region: 'Comayagua',
  country: 'HN',
  heroImage: '/mercado/pasillo-san-pablo.png',
} as const

/**
 * Light copies of heroImage for the home; the full size one stays for previews when it is shared.
 * The phone ones keep only the square center, which is all a phone shows.
 */
export const MERCADO_HERO_PHOTO = {
  phoneAvif: '/mercado/portada-telefono.avif',
  phoneWebp: '/mercado/portada-telefono.webp',
  avif: '/mercado/portada.avif',
  webp: '/mercado/portada.webp',
} as const

/** El Mercado Municipal San Pablo: un lugar dentro del directorio, con su propia página. */
export const SAN_PABLO_MARKET = {
  name: 'Mercado Municipal San Pablo',
  shortName: 'Mercado San Pablo',
  addressLine: 'A 100 metros de la Plaza la Amistad, Siguatepeque, Comayagua',
  streetAddress: 'Mercado Municipal San Pablo, 100 m de Plaza la Amistad',
} as const

/** Mercado San Pablo: 14° 35′ 52″ N, 87° 49′ 52″ O */
export const MERCADO_GEO = {
  label: '14° 35′ 52″ N, 87° 49′ 52″ O',
  latitude: 14.597778,
  longitude: -87.831111,
  landmark: 'Escenario al Aire Libre y Plaza la Amistad',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=14.597778%2C-87.831111',
  howToArrive:
    'El Mercado Municipal San Pablo está en el corazón comercial de Siguatepeque, a pasos del Escenario al Aire Libre y la Plaza la Amistad.',
} as const

export const MERCADO_HOME_COPY = {
  h1: 'Mira qué ofrece Siguatepeque',
  lead: 'Comida, ferreterías, belleza, salud y hospedaje. Encuentra un negocio y escríbele directo.',
  directoryTitle: 'Negocios en Siguatepeque',
  emptyDirectory:
    'Todavía estamos sumando negocios al directorio. Si tienes uno en Siguatepeque, inscríbelo gratis y aparece aquí.',
  categoriesTitle: 'Categorías',
  ownersTitle: 'Pon tu negocio en la vitrina',
  ownersBody:
    'Tu negocio puede tener su propia página, con fotos, horario, dirección y un botón para que te escriban. Es gratis y no necesitas crear una cuenta.',
  reasonsTitle: 'Por qué comprar aquí',
  reasons: [
    {
      title: 'Hablas con el negocio',
      body: 'Le escribes o le llamas directo y te pones de acuerdo sin intermediarios.',
    },
    {
      title: 'Te queda cerca',
      body: 'Puedes ir, ver lo que ofrece y preguntar antes de pagar.',
    },
    {
      title: 'Apoyas a gente de aquí',
      body: 'Tu compra le da trabajo a un negocio de tu ciudad.',
    },
  ],
  howItWorksTitle: '¿Cómo funciona?',
  sanPabloTitle: 'El Mercado San Pablo, desde las 5 de la mañana',
  sanPabloCta: 'Conocer el Mercado San Pablo',
  closingTitle: '¿Qué negocio no puede faltar en Sigua?',
  footerNote: 'Sigua Online es un directorio. Los pedidos, pagos y entregas se acuerdan con cada negocio.',
} as const

/** Social accounts of the brand. Facebook joins once its Page exists. */
export const SIGUA_SOCIAL_LINKS = [
  { label: 'Instagram', href: 'https://www.instagram.com/siguaonline/' },
] as const
