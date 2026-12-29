import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isInSanPabloMarket, vendorLocationLine } from '../lib/mercado/location'
import { sellsGoods, vendorHowToBuy, vendorOfferHeading, vendorOfferType } from '../lib/mercado/buy-flow'
import {
  MERCADO_DIRECTORY_WHATSAPP,
  directoryCorrectionHref,
  vendorPhoneHref,
  vendorReservationHref,
  vendorReservationMessage,
  vendorWhatsAppLabel,
} from '../lib/mercado/whatsapp'
import { mercadoVendorJsonLd } from '../lib/mercado/jsonld'
import { mercadoVendorShareImage, mercadoVendorTitle } from '../lib/mercado/meta'
import { MERCADO_CATEGORY_META } from '../lib/mercado/category-meta'
import { fitWithin, photoAlt } from '../lib/mercado/photos'
import { vendorGallerySchema } from '../lib/mercado/schema'
import { isSanPabloMarketSearch, searchVendors } from '../lib/mercado/search'
import { CARNICERIA_FIXTURE, FERRETERIA_FIXTURE, PATIO_FIXTURE } from './fixtures/vendors'

describe('mercado: ubicación de la ficha', () => {
  it('distingue un puesto del mercado de un negocio de la ciudad', () => {
    assert.equal(isInSanPabloMarket(CARNICERIA_FIXTURE), true)
    assert.equal(vendorLocationLine(CARNICERIA_FIXTURE), 'Mercado San Pablo, Ala de carnes, local 2')
    assert.equal(isInSanPabloMarket(FERRETERIA_FIXTURE), false)
    assert.equal(vendorLocationLine(FERRETERIA_FIXTURE), 'Barrio El Centro, frente al parque')
    assert.equal(vendorLocationLine({ stallLocation: null, address: null }), null)
  })
})

describe('mercado: contacto de la ficha', () => {
  it('sin WhatsApp no hay enlace, y menos al número de soporte', () => {
    assert.equal(vendorReservationHref(FERRETERIA_FIXTURE), null)
    assert.equal(vendorReservationHref(CARNICERIA_FIXTURE), null)
    assert.match(
      vendorReservationHref({ ...CARNICERIA_FIXTURE, whatsapp: '9999-0000' }) ?? '',
      /^https:\/\/wa\.me\/50499990000\?text=/
    )
  })

  it('llama con el código de país', () => {
    assert.equal(vendorPhoneHref('2773-0000'), 'tel:+50427730000')
    assert.equal(vendorPhoneHref('+504 2773 0000'), 'tel:+50427730000')
  })

  it('fuera de comida y mercado no habla de reservar ni recoger', () => {
    for (const category of ['ferreteria', 'salud', 'belleza', 'hospedaje', 'servicios'] as const) {
      const vendor = { ...FERRETERIA_FIXTURE, category }
      const message = vendorReservationMessage(vendor)
      assert.equal(message, 'Hola, te vi en Sigua Online. Quisiera más información.')
      assert.equal(vendorWhatsAppLabel(category), 'Escribir por WhatsApp')
      assert.equal(sellsGoods(category), false)
    }
    assert.equal(vendorWhatsAppLabel('carnes'), 'Pedir por WhatsApp')
  })

  it('el pedido no inventa el producto ni la hora por el cliente', () => {
    const vendor = { ...CARNICERIA_FIXTURE, name: 'El Torito Steak House', category: 'comida', products: ['Carnes'] } as const
    assert.equal(
      vendorReservationMessage(vendor),
      'Hola, te vi en Sigua Online. Quisiera hacer un pedido.'
    )
  })

  it('muestra cómo comprar solo si vende productos y tiene WhatsApp', () => {
    assert.equal(vendorHowToBuy(CARNICERIA_FIXTURE).length, 0)
    assert.equal(vendorHowToBuy({ ...CARNICERIA_FIXTURE, whatsapp: '9999-0000' }).length, 3)
    assert.equal(vendorHowToBuy({ ...FERRETERIA_FIXTURE, whatsapp: '9999-0000' }).length, 0)
  })

  it('los pasos no dan por hecho el pago, la entrega ni que haya que recoger', () => {
    const steps = vendorHowToBuy({ category: 'comida', whatsapp: '9999-0000' })
    assert.equal(steps.length, 3)
    assert.equal(/BAC|efectivo|transferencia|recoge|reserva|fila|olla/i.test(JSON.stringify(steps)), false)
    const listing = readFileSync(join(process.cwd(), 'components/mercado/VendorLanding.tsx'), 'utf8')
    assert.equal(/recoge|reserva por/i.test(listing), false)
  })

  it('las correcciones van a Sigua Online y nombran la ficha', () => {
    const href = directoryCorrectionHref('Ferretería de Prueba', 'https://sigua-online.com/negocios/ferreteria-de-prueba')
    assert.match(href, new RegExp(`wa\\.me/${MERCADO_DIRECTORY_WHATSAPP}\\?text=`))
    const text = decodeURIComponent(href)
    assert.match(text, /Ferretería de Prueba/)
    assert.match(text, /\/negocios\/ferreteria-de-prueba$/)
  })
})

describe('mercado: fotos de la ficha', () => {
  it('comparte la portada; sin fotos, el logo; sin nada, la foto del directorio', () => {
    assert.match(mercadoVendorShareImage(PATIO_FIXTURE).url, /^https?:.*comedor-el-patio-plato\.png/)
    assert.equal(mercadoVendorShareImage(PATIO_FIXTURE).alt, 'Comedor El Patio')
    assert.match(mercadoVendorShareImage(CARNICERIA_FIXTURE).url, /carniceria-la-esquina\.png/)
    const fallback = mercadoVendorShareImage(FERRETERIA_FIXTURE)
    assert.match(fallback.url, /pasillo-san-pablo\.png/)
    // The directory's photo is not a photo of the business, so it does not carry its name.
    assert.equal(fallback.alt, 'Sigua Online')
  })

  it('Google recibe solo fotos del negocio', () => {
    assert.match(JSON.stringify(mercadoVendorJsonLd(PATIO_FIXTURE).image), /comedor-el-patio-plato/)
    assert.equal('image' in mercadoVendorJsonLd(FERRETERIA_FIXTURE), false)
  })

  it('el texto alternativo cabe aunque el nombre use sus 80 caracteres', () => {
    assert.equal(photoAlt('Makeup Bar', 2), 'Makeup Bar, foto 2')
    const alt = photoAlt('N'.repeat(80), 4)
    assert.equal(vendorGallerySchema.safeParse([{ src: 'https://example.com/a.jpg', alt }]).success, true)
    assert.match(alt, /, foto 4$/)
  })

  it('achica sin deformar y nunca agranda', () => {
    assert.deepEqual(fitWithin(4000, 3000), { width: 1280, height: 960 })
    assert.deepEqual(fitWithin(3000, 4000), { width: 960, height: 1280 })
    assert.deepEqual(fitWithin(600, 400), { width: 600, height: 400 })
  })

  it('mide las llamadas además de WhatsApp', () => {
    const buttons = readFileSync(join(process.cwd(), 'components/mercado/VendorWhatsAppButton.tsx'), 'utf8')
    assert.match(buttons, /trackContact\(vendor\.id, 'whatsapp'\)/)
    assert.match(buttons, /trackContact\(vendor\.id, 'phone'\)/)
  })
})

describe('mercado: buscador', () => {
  const vendors = [CARNICERIA_FIXTURE, FERRETERIA_FIXTURE, PATIO_FIXTURE]
  const find = (query: string) => searchVendors(vendors, query).map((vendor) => vendor.slug)

  it('encuentra lo mismo con tilde, sin tilde o en mayúsculas', () => {
    const expected = find('ferretería')
    assert.ok(expected.includes(FERRETERIA_FIXTURE.slug))
    assert.deepEqual(find('ferreteria'), expected)
    assert.deepEqual(find(' FERRETERIA '), expected)
  })

  it('sin texto muestra todos y sin coincidencias, ninguno', () => {
    assert.equal(find('  ').length, vendors.length)
    assert.deepEqual(find('zapatería espacial'), [])
  })

  it('reconoce cuando buscan el Mercado San Pablo', () => {
    for (const query of ['MERCADO', 'merca', 'san pablo', 'San  Pablo ', 'el mercado', 'mercado municipal', 'Mercado San Pablo']) {
      assert.equal(isSanPabloMarketSearch(query), true, query)
    }
    for (const query of ['', '   ', 'san', 'me', 'supermercado', 'marketing', 'ferreteria', 'San Pedro']) {
      assert.equal(isSanPabloMarketSearch(query), false, query)
    }
    const home = readFileSync(join(process.cwd(), 'pages/sigua/index.tsx'), 'utf8')
    assert.match(home, /\{sanPabloSearch && /)
  })
})

describe('belleza mezcla salones y tiendas', () => {
  it('nombra la oferta según la categoría', () => {
    assert.equal(vendorOfferHeading('belleza'), 'Productos y servicios')
    assert.equal(vendorOfferHeading('salud'), 'Servicios')
    assert.equal(vendorOfferHeading('ropa'), 'Productos principales')
    assert.equal(vendorOfferType('belleza'), 'Thing')
    assert.equal(vendorOfferType('hospedaje'), 'Service')
    assert.equal(vendorOfferType('abarrotes'), 'Product')
  })

  it('una perfumería no sale como salón de belleza en Google', () => {
    const title = mercadoVendorTitle({ name: "Ville's Essence", category: 'belleza' })
    assert.equal(title, "Ville's Essence: Belleza y cuidado personal en Siguatepeque")
    assert.doesNotMatch(MERCADO_CATEGORY_META.belleza.title, /Salones de belleza/)
    assert.match(MERCADO_CATEGORY_META.belleza.description, /perfumerías/)
  })
})
