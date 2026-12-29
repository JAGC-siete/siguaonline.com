import type { GetServerSideProps } from 'next'
import { webycitasSitemap } from '../lib/magnet/home-seo'

/** /sitemap.xml of the Webycitas host. The directory's is rewritten to /sigua/sitemap.xml. */
export default function SitemapXml() {
  return null
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=86400')
  res.end(webycitasSitemap())
  return { props: {} }
}
