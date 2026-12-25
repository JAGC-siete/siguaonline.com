export const VENDOR_CATEGORIES = [
  'comida',
  'verduras',
  'frutas',
  'carnes',
  'granos',
  'abarrotes',
  'ropa',
  'calzado',
  'artesanias',
  'ferreteria',
  'salud',
  'belleza',
  'hospedaje',
  'servicios',
  'otros',
] as const

export type VendorCategory = (typeof VENDOR_CATEGORIES)[number]

export const VENDOR_CATEGORY_LABEL: Record<VendorCategory, string> = {
  comida: 'Comida',
  verduras: 'Verduras',
  frutas: 'Frutas',
  carnes: 'Carnes',
  granos: 'Granos',
  abarrotes: 'Abarrotes',
  ropa: 'Ropa',
  calzado: 'Calzado',
  artesanias: 'Artesanías',
  ferreteria: 'Ferretería',
  salud: 'Salud',
  belleza: 'Belleza',
  hospedaje: 'Hospedaje',
  servicios: 'Servicios',
  otros: 'Otros',
}

/** "otros" has no page of its own: nobody searches for it and it says nothing to Google. */
export type VendorCategoryWithPage = Exclude<VendorCategory, 'otros'>

/** Public URL slug (/categoria/<slug>), in the words people type into Google. */
export const VENDOR_CATEGORY_SLUG: Record<VendorCategoryWithPage, string> = {
  comida: 'restaurantes',
  verduras: 'verduras',
  frutas: 'frutas',
  carnes: 'carnes',
  granos: 'granos',
  abarrotes: 'abarrotes',
  ropa: 'ropa',
  calzado: 'calzado',
  artesanias: 'artesanias',
  ferreteria: 'ferreterias',
  salud: 'salud',
  belleza: 'belleza',
  hospedaje: 'hoteles',
  servicios: 'servicios',
}

export const VENDOR_CATEGORIES_WITH_PAGE = VENDOR_CATEGORIES.filter(hasCategoryPage)

export function hasCategoryPage(category: VendorCategory): category is VendorCategoryWithPage {
  return category !== 'otros'
}

export function categoryFromSlug(slug: string): VendorCategoryWithPage | null {
  return VENDOR_CATEGORIES_WITH_PAGE.find((category) => VENDOR_CATEGORY_SLUG[category] === slug) ?? null
}

export function isVendorCategory(value: unknown): value is VendorCategory {
  return typeof value === 'string' && (VENDOR_CATEGORIES as readonly string[]).includes(value)
}
