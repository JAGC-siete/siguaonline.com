/**
 * Contratos Zod del alta/edición de vendedores (admin tenant).
 * Los comparte el formulario y, en el siguiente incremento, el API.
 */

import { z } from 'zod'
import { VENDOR_CATEGORIES } from './categories'
import { RESERVED_VENDOR_SLUGS, slugifyVendorName } from './slug'

export const VENDOR_STATUSES = ['active', 'inactive'] as const
export type VendorStatus = (typeof VENDOR_STATUSES)[number]

export const VENDORS_TABLE = 'mercado_vendors'

function optionalFilled<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((value) => {
    if (typeof value !== 'string') return value
    const trimmed = value.trim()
    return trimmed === '' ? undefined : trimmed
  }, schema.optional())
}

export const vendorNameSchema = z
  .string()
  .trim()
  .min(2, 'El nombre del negocio necesita al menos 2 caracteres.')
  .max(80, 'El nombre no puede pasar de 80 caracteres.')

export const vendorDescriptionSchema = z
  .string()
  .trim()
  .min(10, 'La descripción necesita al menos 10 caracteres.')
  .max(500, 'La descripción no puede pasar de 500 caracteres.')

export const vendorCategorySchema = z.enum(VENDOR_CATEGORIES, {
  message: 'Elige una categoría.',
})

export const vendorStatusSchema = z.enum(VENDOR_STATUSES, {
  message: 'El estado debe ser activo o inactivo.',
})

export const vendorSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'El slug necesita al menos 3 caracteres.')
  .max(63, 'El slug no puede pasar de 63 caracteres.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones simples.')
  .refine((value) => !RESERVED_VENDOR_SLUGS.includes(value), {
    message: 'Ese slug está reservado. Elige otro.',
  })

/** The buttons dial every digit, so two numbers, an extension or a typo would call nobody. */
function isOneNumber(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return /^(504)?\d{8}$/.test(digits) || (value.startsWith('+') && /^(?!504)\d{10,15}$/.test(digits))
}

export const vendorWhatsappSchema = z
  .string()
  .trim()
  .min(8, 'Incluye un número de WhatsApp.')
  .max(30, 'El WhatsApp no puede pasar de 30 caracteres.')
  .refine(isOneNumber, {
    message: 'Escribe un solo WhatsApp con sus 8 dígitos. Si no es de Honduras, empieza con + y el código del país.',
  })

export const vendorPhoneSchema = z
  .string()
  .trim()
  .max(30, 'El teléfono no puede pasar de 30 caracteres.')
  .refine(isOneNumber, {
    message: 'Escribe un solo teléfono con sus 8 dígitos, sin extensión.',
  })

export const VENDOR_CONTACT_REQUIRED_MESSAGE = 'Escribe al menos un WhatsApp o un teléfono.'

export const vendorContactEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Incluye un correo válido para el login del locatario.')
  .max(160, 'El correo no puede pasar de 160 caracteres.')

/** https absoluta o ruta interna. Bloquea javascript:, data:, http. */
export const vendorLogoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      (value.startsWith('/') && !value.startsWith('//')) ||
      (value.startsWith('https://') && z.string().url().safeParse(value).success),
    { message: 'Usa una URL https o una ruta interna que empiece con /.' }
  )

export const vendorStallLocationSchema = z
  .string()
  .trim()
  .min(2, 'La ubicación necesita al menos 2 caracteres.')
  .max(80, 'La ubicación no puede pasar de 80 caracteres.')

export const vendorAddressSchema = z
  .string()
  .trim()
  .min(5, 'La dirección necesita al menos 5 caracteres.')
  .max(160, 'La dirección no puede pasar de 160 caracteres.')

const COORDINATES_MESSAGE = 'Revisa la latitud y la longitud: van las dos o ninguna.'
export const vendorLatitudeSchema = z.number({ message: COORDINATES_MESSAGE }).min(-90, COORDINATES_MESSAGE).max(90, COORDINATES_MESSAGE)
export const vendorLongitudeSchema = z.number({ message: COORDINATES_MESSAGE }).min(-180, COORDINATES_MESSAGE).max(180, COORDINATES_MESSAGE)

/** Both or neither: half a pair puts the business on the equator. */
function hasCoordinatePair(value: { latitude?: number | null; longitude?: number | null }) {
  return (value.latitude ?? null) === null ? (value.longitude ?? null) === null : (value.longitude ?? null) !== null
}

export const vendorHoursNoteSchema = z
  .string()
  .trim()
  .min(2, 'El horario necesita al menos 2 caracteres.')
  .max(80, 'El horario no puede pasar de 80 caracteres.')

export const vendorProductNameSchema = z
  .string()
  .trim()
  .min(2, 'Cada producto necesita al menos 2 caracteres.')
  .max(40, 'Cada producto no puede pasar de 40 caracteres.')

export const vendorProductsSchema = z
  .array(vendorProductNameSchema)
  .min(1, 'Incluye al menos 1 producto principal.')
  .max(5, 'Máximo 5 productos principales.')

export const VENDOR_PAYMENT_METHODS = ['efectivo', 'transferencia_bac'] as const
export type VendorPaymentMethod = (typeof VENDOR_PAYMENT_METHODS)[number]

export const vendorPaymentMethodSchema = z.enum(VENDOR_PAYMENT_METHODS, {
  message: 'Elige efectivo o transferencia BAC.',
})

/** Empty = not confirmed by the business; the listing then shows no payment section. */
export const vendorPaymentMethodsSchema = z
  .array(vendorPaymentMethodSchema)
  .max(4)
  .transform((methods) => [...new Set(methods)])

export const vendorGalleryItemSchema = z.object({
  src: vendorLogoUrlSchema,
  alt: z.string().trim().min(2, 'Cada foto necesita un texto alternativo.').max(80),
})

export const vendorGallerySchema = z.array(vendorGalleryItemSchema).max(4)

function compactStringList(value: unknown) {
  if (!Array.isArray(value)) return value
  return value.filter((item) => typeof item === 'string' && item.trim() !== '')
}

const createVendorFields = {
  name: vendorNameSchema,
  slug: optionalFilled(vendorSlugSchema),
  category: vendorCategorySchema,
  description: vendorDescriptionSchema,
  whatsapp: optionalFilled(vendorWhatsappSchema),
  phone: optionalFilled(vendorPhoneSchema),
  contactEmail: optionalFilled(vendorContactEmailSchema),
  logoUrl: optionalFilled(vendorLogoUrlSchema),
  stallLocation: optionalFilled(vendorStallLocationSchema),
  address: optionalFilled(vendorAddressSchema),
  latitude: vendorLatitudeSchema.nullable().optional(),
  longitude: vendorLongitudeSchema.nullable().optional(),
  hoursNote: optionalFilled(vendorHoursNoteSchema),
  products: z.preprocess(compactStringList, vendorProductsSchema),
  paymentMethods: z.preprocess(
    (value) => (value === undefined || value === null ? [] : value),
    vendorPaymentMethodsSchema.default([])
  ),
  gallery: z.preprocess((value) => (value === undefined || value === null ? [] : value), vendorGallerySchema.default([])),
  status: vendorStatusSchema.default('active'),
  featured: z.boolean().default(false),
  isUnclaimed: z.boolean().default(false),
  vipExpiresAt: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional(),
  vipNotes: optionalFilled(z.string().trim().max(500)),
}

export const createVendorSchema = z
  .object(createVendorFields)
  .refine((payload) => Boolean(payload.whatsapp || payload.phone), {
    message: VENDOR_CONTACT_REQUIRED_MESSAGE,
    path: ['whatsapp'],
  })
  .refine(hasCoordinatePair, { message: COORDINATES_MESSAGE, path: ['latitude'] })

export type CreateVendorInput = z.infer<typeof createVendorSchema>
export type CreateVendorPayload = Omit<CreateVendorInput, 'slug'> & { slug: string }

export const updateVendorSchema = z
  .object({
    name: vendorNameSchema.optional(),
    slug: vendorSlugSchema.optional(),
    category: vendorCategorySchema.optional(),
    description: vendorDescriptionSchema.optional(),
    whatsapp: vendorWhatsappSchema.nullable().optional(),
    phone: vendorPhoneSchema.nullable().optional(),
    contactEmail: vendorContactEmailSchema.nullable().optional(),
    logoUrl: vendorLogoUrlSchema.nullable().optional(),
    stallLocation: vendorStallLocationSchema.nullable().optional(),
    address: vendorAddressSchema.nullable().optional(),
    latitude: vendorLatitudeSchema.nullable().optional(),
    longitude: vendorLongitudeSchema.nullable().optional(),
    hoursNote: vendorHoursNoteSchema.nullable().optional(),
    products: vendorProductsSchema.optional(),
    paymentMethods: vendorPaymentMethodsSchema.optional(),
    gallery: vendorGallerySchema.optional(),
    status: vendorStatusSchema.optional(),
    featured: z.boolean().optional(),
    isUnclaimed: z.boolean().optional(),
    vipExpiresAt: z.string().datetime({ offset: true }).nullable().optional(),
    vipNotes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((payload) => Object.values(payload).some((value) => value !== undefined), {
    message: 'No hay cambios que guardar.',
  })
  .refine((payload) => !(payload.whatsapp === null && payload.phone === null), {
    message: VENDOR_CONTACT_REQUIRED_MESSAGE,
    path: ['whatsapp'],
  })
  .refine(hasCoordinatePair, { message: COORDINATES_MESSAGE, path: ['latitude'] })

export type UpdateVendorInput = z.input<typeof updateVendorSchema>

export function parseCreateVendor(body: unknown) {
  const parsed = createVendorSchema.safeParse(body)
  if (!parsed.success) return parsed

  const slugSource = parsed.data.slug ?? slugifyVendorName(parsed.data.name)
  const slugCheck = vendorSlugSchema.safeParse(slugSource)
  if (!slugCheck.success) return slugCheck

  return {
    success: true as const,
    data: {
      ...parsed.data,
      slug: slugCheck.data,
    },
  }
}

export function parseUpdateVendor(body: unknown) {
  return updateVendorSchema.safeParse(body)
}

export const publicVendorCardSchema = z.object({
  id: z.string().uuid().optional(),
  slug: vendorSlugSchema,
  name: vendorNameSchema,
  category: vendorCategorySchema,
  description: vendorDescriptionSchema,
  whatsapp: vendorWhatsappSchema.nullable(),
  phone: vendorPhoneSchema.nullable(),
  logoUrl: vendorLogoUrlSchema.nullable(),
  /** Stall or aisle inside the San Pablo market. null = the business is elsewhere (see address). */
  stallLocation: vendorStallLocationSchema.nullable(),
  address: vendorAddressSchema.nullable(),
  latitude: vendorLatitudeSchema.nullable(),
  longitude: vendorLongitudeSchema.nullable(),
  hoursNote: vendorHoursNoteSchema.nullable(),
  products: z.array(vendorProductNameSchema).max(5),
  paymentMethods: vendorPaymentMethodsSchema,
  gallery: vendorGallerySchema,
  featured: z.boolean(),
  /** Listed from public sources; the owner has not confirmed it. */
  isUnclaimed: z.boolean(),
  /** The business's own Webycitas page. Set by the server from the linked site, never typed. */
  websiteUrl: z.string().startsWith('https://').max(300).nullable().optional(),
})

export type PublicVendorCard = z.infer<typeof publicVendorCardSchema>
