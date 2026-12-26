import { MAX_PHOTOS } from './photos'

/** Micro-guía del comprador. Sirve igual para una clínica, un hotel o una carnicería. */
export const MERCADO_HOW_IT_WORKS_STEPS = [
  {
    n: 1,
    title: 'Busca',
    body: 'Escribe qué necesitas o elige una categoría.',
  },
  {
    n: 2,
    title: 'Mira',
    body: 'Revisa qué ofrece el negocio y dónde está.',
  },
  {
    n: 3,
    title: 'Contáctalo',
    body: 'Escríbele o llámale. El precio, la cita o la entrega los acuerdas con el negocio.',
  },
] as const

/** For business owners: what happens after they sign up. */
export const MERCADO_LISTING_STEPS = [
  {
    n: 1,
    title: 'Llenas el formulario',
    body: `Cuéntanos qué ofreces y agrega hasta ${MAX_PHOTOS} fotos. El plan Básico es gratis; el Destacado es opcional.`,
  },
  { n: 2, title: 'Lo revisamos', body: 'Te escribimos por WhatsApp.' },
  {
    n: 3,
    title: 'Lo publicamos',
    body: 'Tus clientes ya pueden ver tu página y contactarte.',
  },
] as const
