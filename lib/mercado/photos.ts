/** Rules for listing photos, shared by the public form, the operator panel and the API. */

import type { PublicVendorCard } from './schema'

export const MAX_PHOTOS = 4
/** Decoded size of one photo. Same limit as the mercado-solicitudes bucket. */
export const MAX_PHOTO_BYTES = 1024 * 1024
/**
 * Nothing resizes images after this (images.unoptimized), so the same file serves the card and the
 * listing: big enough for a full-width phone screen, small enough for mobile data.
 */
export const PHOTO_MAX_SIDE = 1280

export type GalleryPhoto = PublicVendorCard['gallery'][number]

const ALT_MAX = 80

/** Name and photo number, within the 80 characters the gallery allows. */
export function photoAlt(businessName: string, position: number): string {
  const suffix = `, foto ${position}`
  const name = businessName.trim() || 'Negocio'
  return `${name.slice(0, ALT_MAX - suffix.length)}${suffix}`
}

/** The cover is the first photo. */
export function coverPhoto(vendor: Pick<PublicVendorCard, 'gallery'>): GalleryPhoto | null {
  return vendor.gallery[0] ?? null
}

export function fitWithin(width: number, height: number, maxSide = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** gallery is free jsonb: keep only what can be shown. */
export function parseGallery(value: unknown): GalleryPhoto[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const src = (item as { src?: unknown }).src
      const alt = (item as { alt?: unknown }).alt
      if (typeof src !== 'string' || typeof alt !== 'string') return null
      return { src, alt }
    })
    .filter((item): item is { src: string; alt: string } => Boolean(item))
    .slice(0, MAX_PHOTOS)
}
