import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  VENDOR_CATEGORIES,
  VENDOR_CATEGORIES_WITH_PAGE,
  VENDOR_CATEGORY_LABEL,
  categoryFromSlug,
} from '../lib/mercado/categories'
import {
  MERCADO_CATEGORY_META,
  categoriesWithListings,
  categoryFromQuery,
  mercadoCategoryJsonLd,
} from '../lib/mercado/category-meta'
import { MERCADO_SEO } from '../lib/mercado/home'
import { FERRETERIA_FIXTURE, PATIO_FIXTURE } from './fixtures/vendors'
import { isPublicMercadoRoute, mercadoCategoryPath } from '../lib/mercado/paths'

describe('mercado: categorías', () => {
  it('todas tienen página menos "otros"', () => {
    assert.equal(VENDOR_CATEGORIES_WITH_PAGE.length, VENDOR_CATEGORIES.length - 1)
    assert.equal((VENDOR_CATEGORIES_WITH_PAGE as readonly string[]).includes('otros'), false)
    assert.ok(VENDOR_CATEGORIES.every((category) => VENDOR_CATEGORY_LABEL[category]))
  })

  it('la URL usa las palabras que la gente busca, y se puede leer de vuelta', () => {
    assert.equal(mercadoCategoryPath('comida'), '/categoria/restaurantes')
    assert.equal(mercadoCategoryPath('ferreteria'), '/categoria/ferreterias')
    assert.equal(mercadoCategoryPath('hospedaje'), '/categoria/hoteles')
    const slugs = VENDOR_CATEGORIES_WITH_PAGE.map((category) => mercadoCategoryPath(category).split('/').pop()!)
    assert.equal(new Set(slugs).size, slugs.length)
    assert.deepEqual(slugs.map(categoryFromSlug), VENDOR_CATEGORIES_WITH_PAGE)
    assert.equal(categoryFromSlug('comida'), null)
    assert.equal(categoryFromSlug('otros'), null)
  })

  it('es una ruta pública', () => {
    assert.equal(isPublicMercadoRoute('/categoria/restaurantes'), true)
  })
})

describe('mercado: texto de las categorías', () => {
  const all = VENDOR_CATEGORIES_WITH_PAGE.map((category) => MERCADO_CATEGORY_META[category])

  it('cada categoría tiene título, H1, descripción e introducción propios', () => {
    assert.equal(Object.keys(MERCADO_CATEGORY_META).length, VENDOR_CATEGORIES_WITH_PAGE.length)
    for (const field of ['title', 'h1', 'description', 'intro'] as const) {
      assert.equal(new Set(all.map((meta) => meta[field])).size, all.length, field)
    }
  })

  it('cabe en el resultado de Google y no exagera', () => {
    for (const meta of all) {
      assert.ok(meta.title.length <= 65, meta.title)
      assert.ok(meta.title.endsWith(` | ${MERCADO_SEO.shortName}`), meta.title)
      assert.match(meta.title, /en Siguatepeque/)
      assert.ok(meta.description.length >= 70 && meta.description.length <= 155, meta.description)
      assert.equal(/\bmejor(es)?\b|\btodos los\b/i.test(Object.values(meta).join(' ')), false, meta.title)
    }
  })

  it('el enlace viejo ?categoria= acepta la clave o la URL', () => {
    assert.equal(categoryFromQuery('ferreteria'), 'ferreteria')
    assert.equal(categoryFromQuery('ferreterias'), 'ferreteria')
    assert.equal(categoryFromQuery('comida'), 'comida')
    assert.equal(categoryFromQuery('restaurantes'), 'comida')
    assert.equal(categoryFromQuery('otros'), null)
    assert.equal(categoryFromQuery('nada'), null)
    assert.equal(categoryFromQuery(['comida']), null)
  })

  it('solo cuenta las categorías con negocios, en el orden de siempre', () => {
    assert.deepEqual(categoriesWithListings([FERRETERIA_FIXTURE, PATIO_FIXTURE, PATIO_FIXTURE]), [
      'comida',
      'ferreteria',
    ])
  })

  it('el JSON-LD lista los negocios y no publica una lista vacía', () => {
    const [breadcrumb, list] = mercadoCategoryJsonLd('ferreteria', [FERRETERIA_FIXTURE])['@graph']
    assert.equal(breadcrumb?.['@type'], 'BreadcrumbList')
    assert.equal(list?.['@type'], 'ItemList')
    assert.equal(list?.itemListElement.length, 1)
    assert.equal(mercadoCategoryJsonLd('calzado', [])['@graph'].length, 1)
  })
})
