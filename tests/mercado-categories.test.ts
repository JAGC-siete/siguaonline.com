import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  VENDOR_CATEGORIES,
  VENDOR_CATEGORIES_WITH_PAGE,
  VENDOR_CATEGORY_LABEL,
  categoryFromSlug,
} from '../lib/mercado/categories'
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
