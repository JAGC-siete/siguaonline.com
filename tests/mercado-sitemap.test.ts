import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { GetServerSidePropsContext } from 'next'
import { directorySitemapEntries, sitemapXml } from '../lib/mercado/sitemap'
import { getServerSideProps } from '../pages/sigua/sitemap.xml'

const vendors = [
  { slug: 'el-torito', category: 'comida' as const, updatedAt: '2026-12-20T10:00:00+00:00' },
  { slug: 'comedor-el-patio', category: 'comida' as const, updatedAt: '2026-12-22T10:00:00+00:00' },
  { slug: 'taller-x', category: 'otros' as const, updatedAt: null },
]
const pathOf = (loc: string) => new URL(loc).pathname

describe('mercado: sitemap', () => {
  it('lista home, inscripción, San Pablo, categorías con negocios y fichas', () => {
    const entries = directorySitemapEntries(vendors)
    assert.deepEqual(entries.map((entry) => pathOf(entry.loc)), [
      '/',
      '/inscripcion',
      '/mercado-san-pablo',
      '/categoria/restaurantes',
      '/negocios/el-torito',
      '/negocios/comedor-el-patio',
      '/negocios/taller-x',
    ])
    assert.ok(entries.every((entry) => /^https?:\/\//.test(entry.loc)))
  })

  it('lastmod es el último cambio real, o no va', () => {
    const lastmod = Object.fromEntries(
      directorySitemapEntries(vendors).map((entry) => [pathOf(entry.loc), entry.lastmod])
    )
    assert.equal(lastmod['/categoria/restaurantes'], '2026-12-22T10:00:00.000Z')
    assert.equal(lastmod['/negocios/el-torito'], '2026-12-20T10:00:00.000Z')
    assert.equal(lastmod['/negocios/taller-x'], undefined)
    assert.equal(lastmod['/inscripcion'], undefined)
  })

  it('sin negocios no anuncia categorías vacías', () => {
    const paths = directorySitemapEntries([]).map((entry) => pathOf(entry.loc))
    assert.deepEqual(paths, ['/', '/inscripcion', '/mercado-san-pablo'])
  })

  it('arma un XML con las URL escapadas', () => {
    const xml = sitemapXml([{ loc: 'https://x.test/?a=1&b=2', lastmod: '2026-12-22T10:00:00.000Z' }])
    assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org/)
    assert.match(xml, /<loc>https:\/\/x\.test\/\?a=1&amp;b=2<\/loc><lastmod>2026-12-22T10:00:00\.000Z<\/lastmod>/)
  })
})

async function requestSitemap() {
  const headers: Record<string, string> = {}
  const res = {
    statusCode: 200,
    body: '',
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value
    },
    end(body: string) {
      this.body = body
    },
  }
  await getServerSideProps({ res } as unknown as GetServerSidePropsContext)
  return { status: res.statusCode, body: res.body, headers }
}

describe('mercado: /sitemap.xml', () => {
  // The order matters: the public client is cached once it can be built.
  it('responde 503 y nunca un sitemap vacío si no puede leer la base', async (t) => {
    t.mock.method(console, 'error', () => {})
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    const { status, body, headers } = await requestSitemap()
    assert.equal(status, 503)
    assert.equal(headers['retry-after'], '300')
    assert.equal(body.includes('<urlset'), false)
  })

  it('responde XML con caché corta', async (t) => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://supabase.test'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test'
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json([{ slug: 'el-torito', category: 'comida', updated_at: '2026-12-20T10:00:00+00:00' }])
    )
    const { status, body, headers } = await requestSitemap()
    assert.equal(status, 200)
    assert.equal(headers['content-type'], 'application/xml; charset=utf-8')
    assert.match(headers['cache-control'], /^public, s-maxage=300/)
    assert.match(body, /\/negocios\/el-torito<\/loc><lastmod>2026-12-20T10:00:00\.000Z/)
  })
})
