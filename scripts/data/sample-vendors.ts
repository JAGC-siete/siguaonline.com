/**
 * Five real businesses of Siguatepeque, listed as Básico and unclaimed. Every fact comes from what
 * the business itself publishes; anything we could not confirm (or that two of its own pages
 * contradict) stays null. No photos or logos: the listing falls back to initials.
 */
import type { CreateVendorInput } from '../../lib/mercado/schema'

/** Written to created_by. It is how the seed finds its own rows, even after the operator changes a slug. */
export function sampleVendorKey(slug: string): string {
  return `seed:siguatepeque-2026-12:${slug}`
}

const CHECKED_ON = '2026-12-23'

export interface DataSource {
  field: 'name' | 'address' | 'coordinates' | 'phone' | 'whatsapp' | 'hours' | 'products'
  url: string
  checked_on: string
}

export interface SampleVendor {
  vendor: Pick<
    CreateVendorInput,
    'name' | 'category' | 'description' | 'whatsapp' | 'phone' | 'address' | 'latitude' | 'longitude' | 'hoursNote' | 'products'
  > & { slug: string }
  sources: DataSource[]
}

function from(url: string, ...fields: DataSource['field'][]): DataSource[] {
  return fields.map((field) => ({ field, url, checked_on: CHECKED_ON }))
}

export const SAMPLE_VENDORS: SampleVendor[] = [
  {
    vendor: {
      slug: 'el-torito-steak-house',
      name: 'El Torito Steak House',
      category: 'comida',
      description:
        'Restaurante de carnes sobre la carretera CA-5, en la esquina opuesta a Uniplaza. Abre todos los días desde las 11:30 de la mañana.',
      phone: '2773-3500',
      address: 'Carretera CA-5, esquina opuesta a Uniplaza',
      latitude: 14.5824967,
      longitude: -87.8460959,
      hoursNote: 'Lun–Sáb 11:30–21:00, Dom 11:30–20:00',
      products: ['Carnes'],
    },
    sources: [
      ...from('https://eltoritosteakhouse.com/', 'name', 'address', 'phone', 'hours', 'products'),
      ...from(
        'https://www.google.com/maps/place/El+Torito+Steak+House+Siguatepeque/data=!4m2!3m1!1s0x8f65950616c26597:0x2b62f499ec15944f',
        'coordinates'
      ),
    ],
  },
  {
    vendor: {
      slug: 'ferreteria-el-carmen',
      name: 'Ferretería El Carmen',
      category: 'ferreteria',
      description:
        'Ferretería de Siguatepeque desde 1997. Vende materiales de construcción, herramientas, fontanería, productos eléctricos y pinturas.',
      whatsapp: '3283-4584',
      phone: '2773-2429',
      address: 'Calle 21 de Agosto, Barrio El Carmen, entre 4ta y 3era Ave. N.O.',
      latitude: 14.597529,
      longitude: -87.835821,
      hoursNote: 'Lun–Vie 7:30–18:00, Sáb 7:30–16:00',
      products: ['Materiales de construcción', 'Herramientas', 'Fontanería', 'Productos eléctricos', 'Pinturas'],
    },
    sources: [
      ...from('https://ferrecarmen.com/', 'name', 'address', 'phone', 'whatsapp', 'hours', 'products'),
      ...from(
        'https://www.google.com/maps/place/Ferreter%C3%ADa+El+Carmen/data=!4m2!3m1!1s0x8f65959f5dc1fe67:0x65c9bee2a2b6fa40',
        'coordinates'
      ),
    ],
  },
  {
    vendor: {
      slug: 'sonrident-siguatepeque',
      name: 'Sonrident Siguatepeque',
      category: 'salud',
      description:
        'Clínica dental en el segundo nivel del Mall Beit Jala. Ofrece ortodoncia, implantes, cirugía de cordales, obturaciones y blanqueamiento dental.',
      phone: '9995-6336',
      address: 'Barrio San Juan, Mall Beit Jala, segundo nivel',
      latitude: 14.591986,
      longitude: -87.8337588,
      // Its site and its Maps listing publish different hours.
      hoursNote: undefined,
      products: ['Ortodoncia', 'Implantes dentales', 'Cirugía de cordales', 'Obturaciones', 'Blanqueamiento dental'],
    },
    sources: [
      ...from('https://sonrident.club/sonrident-mall-beit-jala/', 'name', 'address', 'phone', 'products'),
      ...from(
        'https://www.google.com/maps/place/Sonrident+Siguatepeque/data=!4m2!3m1!1s0x8f6595e00fb3ca01:0xa935f6d7b2b93bf3',
        'coordinates'
      ),
    ],
  },
  {
    vendor: {
      slug: 'makeup-bar',
      name: 'Makeup Bar',
      category: 'belleza',
      description:
        'Salón de belleza en el segundo piso del Edificio Mi Plaza. Maquillaje, cabello, color, uñas y depilación con cera.',
      phone: '8939-0106',
      address: 'Edificio Mi Plaza, segundo piso, contiguo a Policlínica Munguía',
      latitude: 14.601422,
      longitude: -87.8311054,
      // Google Maps says it opens at 9:00 and Fresha at 8:00.
      hoursNote: undefined,
      products: ['Maquillaje', 'Servicio de cabello', 'Color', 'Uñas', 'Depilación con cera'],
    },
    sources: [
      ...from('https://www.facebook.com/makeupbarhn', 'name', 'address'),
      ...from('https://makeupbarhn.com/policies/contact-information', 'phone'),
      ...from('https://www.fresha.com/a/makeup-bar-siguatepeque-h5vq-w4f-d1o74cvx', 'products'),
      ...from(
        'https://www.google.com/maps/place/Makeup+Bar/data=!4m2!3m1!1s0x8f6595a0bac8cfc9:0x471033f2ff115f13',
        'coordinates'
      ),
    ],
  },
  {
    vendor: {
      slug: 'park-place-hotel',
      name: 'Park Place Hotel',
      category: 'hospedaje',
      description:
        'Hotel en el centro de Siguatepeque, atrás del Parque Central. Incluye desayuno buffet y tiene piscina, restaurante y salones para eventos.',
      whatsapp: '9460-0784',
      phone: '9460-0784',
      address: 'Atrás del Parque Central, esquina opuesta',
      latitude: 14.5971184,
      longitude: -87.8275467,
      hoursNote: 'Recepción 24 horas',
      products: ['Habitaciones', 'Desayuno buffet incluido', 'Restaurante', 'Piscina', 'Salones para eventos'],
    },
    sources: [
      ...from('https://parkplacehotelhn.com/', 'name', 'address', 'phone', 'whatsapp', 'hours', 'products'),
      ...from(
        'https://www.google.com/maps/place/Park+Place+Hotel/data=!4m2!3m1!1s0x8f6595a663e0a80f:0x83857301ba8ffca8',
        'coordinates'
      ),
    ],
  },
]
