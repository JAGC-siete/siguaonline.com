/** Hand-written SEO copy and structured data for /categoria/<slug>. */

import {
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABEL,
  VENDOR_CATEGORY_SLUG,
  categoryFromSlug,
  hasCategoryPage,
  isVendorCategory,
  type VendorCategory,
  type VendorCategoryWithPage,
} from './categories'
import { mercadoHomeCanonical, mercadoVendorCanonical } from './meta'
import { mercadoCategoryPath } from './paths'
import { mercadoAbsoluteUrl } from './public-url'
import type { PublicVendorCard } from './schema'

interface CategoryMeta {
  title: string
  h1: string
  description: string
  intro: string
}

export const MERCADO_CATEGORY_META: Record<VendorCategoryWithPage, CategoryMeta> = {
  comida: {
    title: 'Restaurantes en Siguatepeque | Sigua Online',
    h1: 'Restaurantes en Siguatepeque',
    description:
      'Restaurantes y comedores en Siguatepeque: mira qué ofrece cada uno y contáctalo directo para preguntar o hacer tu pedido.',
    intro:
      '¿Dónde comer en Sigua? Aquí están los restaurantes y comedores publicados en el directorio, con la forma de contactar a cada uno.',
  },
  verduras: {
    title: 'Verdulerías en Siguatepeque | Sigua Online',
    h1: 'Verdulerías en Siguatepeque',
    description:
      'Venta de verduras en Siguatepeque: encuentra verdulerías y puestos, y pregúntales directo qué tienen para hoy.',
    intro:
      'Verdulerías y puestos de verduras de Siguatepeque. Los precios y lo que hay disponible cambian seguido, así que pregunta directo.',
  },
  frutas: {
    title: 'Fruterías en Siguatepeque | Sigua Online',
    h1: 'Fruterías en Siguatepeque',
    description:
      'Venta de frutas en Siguatepeque: encuentra fruterías y puestos, y pregunta directo qué fruta tienen de temporada.',
    intro:
      'Fruterías y puestos de fruta de Siguatepeque. Contacta al vendedor para saber qué hay de temporada.',
  },
  carnes: {
    title: 'Carnicerías en Siguatepeque | Sigua Online',
    h1: 'Carnicerías en Siguatepeque',
    description:
      'Carnicerías en Siguatepeque: busca dónde comprar res, cerdo o pollo y contacta al negocio para apartar tu pedido.',
    intro:
      'Carnicerías y ventas de carne de Siguatepeque. Pregunta directo por los cortes y el precio por libra.',
  },
  granos: {
    title: 'Venta de granos en Siguatepeque | Sigua Online',
    h1: 'Venta de granos en Siguatepeque',
    description:
      'Venta de frijoles, maíz, arroz y otros granos en Siguatepeque. Encuentra el negocio y pregunta precios directo.',
    intro:
      'Negocios de Siguatepeque que venden granos. Pregunta directo el precio por libra o por quintal.',
  },
  abarrotes: {
    title: 'Pulperías y abarroterías en Siguatepeque | Sigua Online',
    h1: 'Pulperías y abarroterías en Siguatepeque',
    description:
      'Pulperías y abarroterías en Siguatepeque: encuentra dónde comprar lo de la casa y contacta directo al negocio.',
    intro:
      'Pulperías, abarroterías y tiendas de consumo diario de Siguatepeque, con la forma de contactar a cada una.',
  },
  ropa: {
    title: 'Tiendas de ropa en Siguatepeque | Sigua Online',
    h1: 'Tiendas de ropa en Siguatepeque',
    description:
      'Tiendas de ropa en Siguatepeque: mira qué vende cada una y pregunta directo por tallas, precios y horarios.',
    intro:
      'Tiendas de ropa de Siguatepeque. Antes de ir, pregunta por tu talla y por lo que andas buscando.',
  },
  calzado: {
    title: 'Zapaterías en Siguatepeque | Sigua Online',
    h1: 'Zapaterías en Siguatepeque',
    description:
      'Zapaterías y venta de calzado en Siguatepeque: encuentra el negocio y pregunta directo por tu número y precio.',
    intro:
      'Zapaterías y ventas de calzado de Siguatepeque. Pregunta directo si tienen tu número.',
  },
  artesanias: {
    title: 'Artesanías en Siguatepeque | Sigua Online',
    h1: 'Artesanías en Siguatepeque',
    description:
      'Artesanías en Siguatepeque: encuentra talleres y tiendas de productos hechos a mano y contacta a quien los vende.',
    intro:
      'Talleres y tiendas de artesanías de Siguatepeque. Pregunta directo por encargos y precios.',
  },
  ferreteria: {
    title: 'Ferreterías en Siguatepeque | Sigua Online',
    h1: 'Ferreterías en Siguatepeque',
    description:
      'Ferreterías en Siguatepeque: encuentra materiales y herramientas y contacta a la ferretería antes de ir.',
    intro:
      'Ferreterías de Siguatepeque. Llama o escribe antes para confirmar que tienen lo que necesitas.',
  },
  salud: {
    title: 'Clínicas y salud en Siguatepeque | Sigua Online',
    h1: 'Clínicas y salud en Siguatepeque',
    description:
      'Clínicas y servicios de salud en Siguatepeque: encuentra el consultorio y contáctalo directo para pedir tu cita.',
    intro:
      'Clínicas, consultorios y negocios de salud de Siguatepeque. Confirma horarios y citas directo con cada uno.',
  },
  belleza: {
    title: 'Belleza y cuidado personal en Siguatepeque | Sigua Online',
    h1: 'Belleza y cuidado personal en Siguatepeque',
    description:
      'Salones de belleza, barberías, perfumerías y tiendas de cosméticos en Siguatepeque: mira lo que ofrecen y contáctalos directo.',
    intro:
      'Salones, barberías, perfumerías y tiendas de belleza de Siguatepeque. Escríbeles directo para tu cita o tu pedido.',
  },
  hospedaje: {
    title: 'Hoteles en Siguatepeque | Sigua Online',
    h1: 'Hoteles en Siguatepeque',
    description:
      'Hoteles y hospedajes en Siguatepeque: compara opciones y contacta directo para preguntar precio y disponibilidad.',
    intro:
      'Hoteles y hospedajes de Siguatepeque. El precio y la disponibilidad los confirmas directo con cada lugar.',
  },
  servicios: {
    title: 'Servicios en Siguatepeque | Sigua Online',
    h1: 'Servicios en Siguatepeque',
    description:
      'Servicios en Siguatepeque: encuentra quién te ayude con reparaciones, trámites y más, y contáctalo directo.',
    intro:
      'Negocios y personas que ofrecen servicios en Siguatepeque. Cuéntales directo qué necesitas.',
  },
}

/** Category page an old `/?categoria=x` link should go to; accepts the key or the URL slug. */
export function categoryFromQuery(value: unknown): VendorCategoryWithPage | null {
  if (typeof value !== 'string') return null
  if (isVendorCategory(value)) return hasCategoryPage(value) ? value : null
  return categoryFromSlug(value)
}

export function categoriesWithListings(vendors: Array<Pick<PublicVendorCard, 'category'>>): VendorCategory[] {
  const listed = new Set<string>(vendors.map((vendor) => vendor.category))
  return VENDOR_CATEGORIES.filter((category) => listed.has(category))
}

export function mercadoCategoryCanonical(category: VendorCategoryWithPage) {
  return mercadoAbsoluteUrl(mercadoCategoryPath(category))
}

export function mercadoCategoryJsonLd(category: VendorCategoryWithPage, vendors: PublicVendorCard[]) {
  const url = mercadoCategoryCanonical(category)
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': `${url}#ruta`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Negocios', item: mercadoHomeCanonical() },
      { '@type': 'ListItem', position: 2, name: VENDOR_CATEGORY_LABEL[category], item: url },
    ],
  }
  const list = {
    '@type': 'ItemList',
    '@id': `${url}#${VENDOR_CATEGORY_SLUG[category]}`,
    name: MERCADO_CATEGORY_META[category].h1,
    itemListElement: vendors.map((vendor, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: vendor.name,
      url: mercadoVendorCanonical(vendor.slug),
    })),
  }

  return {
    '@context': 'https://schema.org',
    '@graph': vendors.length > 0 ? [breadcrumb, list] : [breadcrumb],
  }
}
