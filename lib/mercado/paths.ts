/**
 * Rutas de Sigua Online (sigua-online.com).
 * Directorio en /, fichas en /negocios/[slug]. Admin vive bajo /app/mercado.
 * Son las rutas públicas del host del directorio; los archivos viven bajo pages/sigua
 * y middleware.ts los reescribe (ver lib/hosts.ts).
 */

import { VENDOR_CATEGORY_SLUG, type VendorCategoryWithPage } from './categories'

/** Where the directory's pages live inside the app; never shown in a public URL. */
export const SIGUA_PAGES_PREFIX = '/sigua'

/** Public path for a route path: `/sigua/app/mercado` → `/app/mercado`. Public paths pass through. */
export function stripSiguaPrefix(pathname: string): string {
  if (pathname === SIGUA_PAGES_PREFIX) return '/'
  if (pathname.startsWith(`${SIGUA_PAGES_PREFIX}/`)) return pathname.slice(SIGUA_PAGES_PREFIX.length)
  return pathname
}

export const MERCADO_PUBLIC_PREFIX = '/'
export const MERCADO_VENDOR_PREFIX = '/negocios'
export const MERCADO_CATEGORY_PREFIX = '/categoria'
/** /inscripcion?negocio=<slug>: the owner wants to take over that listing. */
export const MERCADO_CLAIM_QUERY = 'negocio'
/** Página del Mercado Municipal San Pablo dentro del directorio. */
export const MERCADO_V2_PREFIX = '/mercado-san-pablo'
/** Rutas de la marca anterior: solo existen para redirigir con 301 (ver lib/hosts.ts). */
export const LEGACY_DIRECTORY_PREFIX = '/mercadosanpablosigua'
export const LEGACY_SAN_PABLO_PREFIX = '/mercadosanpablosiguav2'
export const MERCADO_LEGACY_PREFIX = '/mercado'
export const MERCADO_ADMIN_HOME_PATH = '/app/mercado'
export const MERCADO_ADMIN_PATH = '/app/mercado/fichas'
export const MERCADO_ADMIN_SETTINGS_PATH = '/app/mercado/configuracion'
/** @deprecated Usar APP_LOGIN_PATH. Se mantiene para redirects 301. */
export const MERCADO_ADMIN_LOGIN_PATH = '/app/mercado/login'
export const APP_LOGIN_PATH = '/app/login'
export const APP_FORGOT_PASSWORD_PATH = '/app/forgot-password'
export const APP_HOME_PATH = '/app'
export const AUTH_UPDATE_PASSWORD_PATH = '/auth/update-password'
export const AUTH_LOGIN_API_PATH = '/api/auth/login'
export const AUTH_LOGOUT_API_PATH = '/api/auth/logout'
export const AUTH_FORGOT_PASSWORD_API_PATH = '/api/auth/forgot-password'
export const AUTH_HEARTBEAT_API_PATH = '/api/auth/heartbeat'
export const MERCADO_VENDORS_API_PATH = '/api/admin/mercado/vendors'
export const MERCADO_VENDORS_UPLOAD_API_PATH = '/api/admin/mercado/upload'
export const MERCADO_VENDORS_INVITE_API_PATH = '/api/admin/mercado/invite'
export const MERCADO_ADMIN_SETTINGS_API_PATH = '/api/admin/mercado/settings'
export const MERCADO_ADMIN_STATS_API_PATH = '/api/admin/mercado/stats'
export const MERCADO_SITE_PUBLIC_API_PATH = '/api/mercado/site-public'
export const MERCADO_WA_CLICK_API_PATH = '/api/mercado/wa-click'
export const MERCADO_INSCRIPTION_PATH = '/inscripcion'
export const MERCADO_INSCRIPTION_API_PATH = '/api/mercado/inscriptions'
export const MERCADO_APPLICATIONS_ADMIN_PATH = '/app/mercado/solicitudes'
export const MERCADO_APPLICATIONS_ADMIN_API_PATH = '/api/admin/mercado/applications'
export const MERCADO_SITE_DRAFT_API_PATH = '/api/admin/mercado/site-draft'
export const MERCADO_SITE_SEARCH_API_PATH = '/api/admin/mercado/site-search'
/** @deprecated Login unificado usa AUTH_LOGIN_API_PATH. */
export const MERCADO_ADMIN_LOGIN_API_PATH = '/api/mercado/admin/login'
export const MERCADO_ADMIN_LOGOUT_API_PATH = '/api/mercado/admin/logout'

export const MERCADO_APPLICATION_PHOTO_API_PATH = '/api/admin/mercado/application-photo'

export const MERCADO_STORAGE_BUCKET = 'mercado-san-pablo'
/** Private: photos sent with a request, before the operator has looked at them. */
export const MERCADO_APPLICATION_PHOTOS_BUCKET = 'mercado-solicitudes'

export function mercadoHomePath(): string {
  return MERCADO_PUBLIC_PREFIX
}

export function mercadoV2HomePath(): string {
  return MERCADO_V2_PREFIX
}

export function mercadoVendorPath(slug: string): string {
  return `${MERCADO_VENDOR_PREFIX}/${slug}`
}

export function mercadoInscriptionPath(): string {
  return MERCADO_INSCRIPTION_PATH
}

export function mercadoClaimPath(vendorSlug: string): string {
  return `${MERCADO_INSCRIPTION_PATH}?${MERCADO_CLAIM_QUERY}=${encodeURIComponent(vendorSlug)}`
}

export function mercadoCategoryPath(category: VendorCategoryWithPage): string {
  return `${MERCADO_CATEGORY_PREFIX}/${VENDOR_CATEGORY_SLUG[category]}`
}

export function mercadoAdminHomePath(): string {
  return MERCADO_ADMIN_HOME_PATH
}

export function mercadoAdminListPath(): string {
  return MERCADO_ADMIN_PATH
}

/** New listing prefilled from a Webycitas client's published page. */
export function mercadoAdminNewFromSitePath(siteId: string): string {
  return `${MERCADO_ADMIN_PATH}/nueva?site=${encodeURIComponent(siteId)}`
}

export function mercadoAdminSettingsPath(): string {
  return MERCADO_ADMIN_SETTINGS_PATH
}

export function mercadoAdminNewPath(fromApplicationId?: string): string {
  const base = `${MERCADO_ADMIN_PATH}/nueva`
  if (!fromApplicationId) return base
  return `${base}?from=${encodeURIComponent(fromApplicationId)}`
}

export function mercadoAdminEditPath(id: string): string {
  return `${MERCADO_ADMIN_PATH}/${id}`
}

export function mercadoApplicationsAdminPath(): string {
  return MERCADO_APPLICATIONS_ADMIN_PATH
}

export function appLoginPath(redirect?: string): string {
  if (!redirect || redirect === APP_LOGIN_PATH) return APP_LOGIN_PATH
  return `${APP_LOGIN_PATH}?redirect=${encodeURIComponent(redirect)}`
}

/** @deprecated Usar appLoginPath. */
export function mercadoAdminLoginPath(next?: string): string {
  if (!next || next === MERCADO_ADMIN_LOGIN_PATH || next === APP_LOGIN_PATH) {
    return appLoginPath('/app/mercado')
  }
  return appLoginPath(next)
}

export function isPublicMercadoRoute(pathname: string): boolean {
  return (
    pathname === MERCADO_PUBLIC_PREFIX ||
    matchesPrefix(pathname, MERCADO_VENDOR_PREFIX) ||
    matchesPrefix(pathname, MERCADO_CATEGORY_PREFIX) ||
    matchesPrefix(pathname, MERCADO_INSCRIPTION_PATH) ||
    matchesPrefix(pathname, MERCADO_V2_PREFIX)
  )
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}
