/**
 * schema.org data for the Webycitas home: Organization, Service with its HNL offers, FAQPage.
 */

import { siteAbsoluteUrl } from '../site'
import { WEBYCITAS_PRICING_PACKS } from './demo-local'
import { HOME_FAQ, HOME_FAQ_PENDING, yearlyAmount } from './home'

export const HOME_OG_IMAGE = { path: '/og/webycitas-home.png', width: 1200, height: 630 } as const

export function homeOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Webycitas',
    url: siteAbsoluteUrl('/'),
    areaServed: { '@type': 'Country', name: 'Honduras' },
  }
}

function unitPrice(price: number, unitCode: 'MON' | 'ANN') {
  return { '@type': 'UnitPriceSpecification', price, priceCurrency: 'HNL', unitCode }
}

export function homeServiceSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Página web y perfil de Google Maps para negocios',
    serviceType: 'Diseño de páginas web para pequeños negocios',
    provider: { '@type': 'Organization', name: 'Webycitas', url: siteAbsoluteUrl('/') },
    areaServed: { '@type': 'Country', name: 'Honduras' },
    offers: WEBYCITAS_PRICING_PACKS.map((pack) => ({
      '@type': 'Offer',
      name: pack.perModule ? `Módulo (${pack.name})` : pack.name,
      description: pack.blurb,
      price: pack.monthly,
      priceCurrency: 'HNL',
      priceSpecification: [unitPrice(pack.monthly, 'MON'), unitPrice(yearlyAmount(pack.monthly), 'ANN')],
    })),
  }
}

/** Only questions with a real answer: a placeholder must never reach search results. */
export function homeFaqSchema() {
  const answered = HOME_FAQ.filter((item) => item.answer !== HOME_FAQ_PENDING)
  if (answered.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: answered.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}


/** Public pages of the Webycitas host. The /ejemplos pages are noindex and stay out. */
export const WEBYCITAS_SITEMAP_PATHS = ['/', '/privacidad', '/terminos'] as const

/** Google ignores a relative Sitemap line, so it is built from the site origin. */
export function webycitasRobots(): string {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteAbsoluteUrl('/sitemap.xml')}\n`
}

export function webycitasSitemap(): string {
  const urls = WEBYCITAS_SITEMAP_PATHS.map((path) => `  <url><loc>${siteAbsoluteUrl(path)}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}
