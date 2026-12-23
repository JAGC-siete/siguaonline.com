import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { directorySitemapEntries, sitemapXml } from '../lib/mercado/sitemap'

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
