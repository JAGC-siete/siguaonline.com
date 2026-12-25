import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parseCreateVendor, parseUpdateVendor } from '../lib/mercado/schema'
import { slugifyVendorName } from '../lib/mercado/slug'
import { SAMPLE_VENDORS } from '../scripts/data/sample-vendors'

const valid = {
  name: 'Comedor El Patio',
  category: 'comida',
  description: 'Comida corrida y caldo de res en el pasillo de comedores.',
  whatsapp: '9999-0000',
  products: ['Caldo de res', 'Sopa de mondongo', 'Plato del día', 'Tortillas hechas a mano', 'Café de olla'],
}

describe('mercado: alta de vendedor', () => {
  it('acepta nombre, categoría, descripción y WhatsApp, y genera slug', () => {
    const parsed = parseCreateVendor(valid)
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.equal(parsed.data.slug, 'comedor-el-patio')
      assert.equal(parsed.data.status, 'active')
      assert.equal(parsed.data.featured, false)
    }
  })

  it('omite logo, ubicación y horario vacíos', () => {
    const parsed = parseCreateVendor({
      ...valid,
      slug: 'comedor-el-patio',
      logoUrl: '  ',
      stallLocation: '',
      hoursNote: '  ',
    })
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.equal(parsed.data.logoUrl, undefined)
      assert.equal(parsed.data.stallLocation, undefined)
      assert.equal(parsed.data.hoursNote, undefined)
    }
  })

  it('guarda ubicación y logo cuando vienen llenos', () => {
    const parsed = parseCreateVendor({
      ...valid,
      stallLocation: 'Pasillo 1, local 8',
      logoUrl: '/mercado/comedor-el-patio.webp',
      hoursNote: 'Lun–Sáb 6:00–15:00',
    })
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.equal(parsed.data.stallLocation, 'Pasillo 1, local 8')
      assert.equal(parsed.data.logoUrl, '/mercado/comedor-el-patio.webp')
    }
  })

  it('rechaza WhatsApp incompleto', () => {
    const parsed = parseCreateVendor({ ...valid, whatsapp: '12' })
    assert.equal(parsed.success, false)
  })

  it('rechaza categoría inexistente', () => {
    const parsed = parseCreateVendor({ ...valid, category: 'nomina' })
    assert.equal(parsed.success, false)
  })

  it('rechaza slug reservado', () => {
    const parsed = parseCreateVendor({ ...valid, slug: 'admin' })
    assert.equal(parsed.success, false)
  })

  it('rechaza logo http', () => {
    const parsed = parseCreateVendor({ ...valid, logoUrl: 'http://example.com/logo.png' })
    assert.equal(parsed.success, false)
  })

  it('exige al menos un producto principal', () => {
    const parsed = parseCreateVendor({ ...valid, products: ['', '  '] })
    assert.equal(parsed.success, false)
  })

  it('guarda productos y no inventa formas de pago', () => {
    const parsed = parseCreateVendor(valid)
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.equal(parsed.data.products.length, 5)
      assert.deepEqual(parsed.data.paymentMethods, [])
      assert.equal(parsed.data.isUnclaimed, false)
    }
    const withBac = parseCreateVendor({ ...valid, paymentMethods: ['transferencia_bac', 'transferencia_bac'] })
    assert.deepEqual(withBac.success && withBac.data.paymentMethods, ['transferencia_bac'])
  })

  it('acepta un negocio solo con teléfono, pero no uno sin contacto', () => {
    const { whatsapp: _whatsapp, ...noContact } = valid
    assert.equal(parseCreateVendor({ ...noContact, phone: '2773-2429' }).success, true)
    assert.equal(parseCreateVendor({ ...noContact, whatsapp: '', phone: '' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, phone: '2773' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, phone: '+504 2773-2429' }).success, true)
    assert.equal(parseCreateVendor({ ...noContact, phone: '2773-2429 / 2773-2430' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, phone: '2773-2429 ext. 12' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, whatsapp: '99990-0001' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, whatsapp: '+504 9999-000' }).success, false)
    assert.equal(parseCreateVendor({ ...noContact, whatsapp: '+1 305 555 0100' }).success, true)
  })

  it('pide latitud y longitud juntas', () => {
    assert.equal(parseCreateVendor({ ...valid, latitude: 14.59, longitude: -87.83 }).success, true)
    assert.equal(parseCreateVendor({ ...valid, latitude: 14.59 }).success, false)
    assert.equal(parseCreateVendor({ ...valid, latitude: 140, longitude: -87.83 }).success, false)
  })
})

describe('mercado: edición', () => {
  it('exige al menos un campo', () => {
    const parsed = parseUpdateVendor({})
    assert.equal(parsed.success, false)
  })

  it('acepta cambio de estado', () => {
    const parsed = parseUpdateVendor({ status: 'inactive' })
    assert.equal(parsed.success, true)
  })

  it('deja quitar el WhatsApp, pero no los dos contactos a la vez', () => {
    assert.equal(parseUpdateVendor({ whatsapp: null }).success, true)
    assert.equal(parseUpdateVendor({ whatsapp: null, phone: null }).success, false)
  })
})

describe('mercado: slug', () => {
  it('normaliza acentos y espacios', () => {
    assert.equal(slugifyVendorName('Verduras Doña Marta'), 'verduras-dona-marta')
  })
})

describe('mercado: fichas de muestra', () => {
  it('son 5 negocios válidos, de rubros distintos y nunca Destacado', () => {
    assert.equal(SAMPLE_VENDORS.length, 5)
    assert.equal(new Set(SAMPLE_VENDORS.map(({ vendor }) => vendor.category)).size, 5)
    for (const { vendor } of SAMPLE_VENDORS) {
      const parsed = parseCreateVendor({ ...vendor, isUnclaimed: true })
      assert.equal(parsed.success, true, vendor.slug)
      if (parsed.success) assert.equal(parsed.data.featured, false)
    }
  })

  it('cada dato publicado tiene una fuente https con fecha', () => {
    for (const { vendor, sources } of SAMPLE_VENDORS) {
      const sourced = new Set(sources.map((source) => source.field))
      const published = [
        ['name', vendor.name],
        ['address', vendor.address],
        ['coordinates', vendor.latitude],
        ['phone', vendor.phone],
        ['whatsapp', vendor.whatsapp],
        ['hours', vendor.hoursNote],
        ['products', vendor.products],
      ] as const
      for (const [field, value] of published) {
        assert.equal(sourced.has(field), Boolean(value), `${vendor.slug}: ${field}`)
      }
      for (const source of sources) {
        assert.match(source.url, /^https:\/\//)
        assert.match(source.checked_on, /^\d{4}-\d{2}-\d{2}$/)
      }
    }
  })
})
