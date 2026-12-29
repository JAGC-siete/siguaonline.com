export function siteOrigin(): string {
  const raw = (process.env.NEXT_PUBLIC_MERCADO_SITE_URL || '').replace(/\/$/, '')
  if (raw && !/localhost|127\.0\.0\.1/i.test(raw)) return raw
  if (typeof window !== 'undefined') return window.location.origin
  return raw || 'http://localhost:3000'
}

/**
 * Sigua Online's origin seen from another host (the Webycitas admin). Locally the directory answers
 * on sigua.localhost with the same port, see lib/hosts.ts.
 */
export function siguaOriginFrom(currentOrigin: string): string {
  const raw = (process.env.NEXT_PUBLIC_MERCADO_SITE_URL || '').replace(/\/$/, '')
  if (raw && !/localhost|127\.0\.0\.1/i.test(raw)) return raw
  try {
    const url = new URL(currentOrigin)
    return `${url.protocol}//sigua.localhost${url.port ? `:${url.port}` : ''}`
  } catch {
    return raw || 'http://sigua.localhost:3000'
  }
}

export function siteAbsoluteUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`
}

export const SEO_BASE_URL = process.env.NEXT_PUBLIC_MERCADO_SITE_URL?.replace(/\/$/, '') || 'http://localhost:3000'
