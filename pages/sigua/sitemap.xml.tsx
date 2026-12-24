import type { GetServerSideProps } from 'next'
import { logger } from '../../lib/logger'
import { directorySitemapEntries, sitemapXml } from '../../lib/mercado/sitemap'
import { listSitemapVendors } from '../../lib/mercado/vendors-db'

/** /sitemap.xml of the directory host (middleware rewrites it here). The response is written below. */
export default function SitemapXml() {
  return null
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  try {
    const xml = sitemapXml(directorySitemapEntries(await listSitemapVendors()))
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
    res.end(xml)
  } catch (err) {
    // Never an empty sitemap: it would tell Google that every listing is gone.
    logger.error('mercado: sitemap', { error: err instanceof Error ? err.message : String(err) })
    res.statusCode = 503
    res.setHeader('Retry-After', '300')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.end('El mapa del sitio no está disponible en este momento. Intenta de nuevo en unos minutos.')
  }
  return { props: {} }
}
