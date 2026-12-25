import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isInSanPabloMarket, vendorLocationLine } from '../lib/mercado/location'
import { sellsGoods, vendorBuySteps, vendorHowToBuy } from '../lib/mercado/buy-flow'
import {
  MERCADO_DIRECTORY_WHATSAPP,
  directoryCorrectionHref,
  vendorPhoneHref,
  vendorReservationHref,
  vendorReservationMessage,
  vendorWhatsAppLabel,
} from '../lib/mercado/whatsapp'
import { CARNICERIA_FIXTURE, FERRETERIA_FIXTURE } from './fixtures/vendors'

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
      assert.equal(message, `Hola, vi ${vendor.name} en Sigua Online. Quisiera más información.`)
      assert.equal(vendorWhatsAppLabel(category, 'card'), 'Escribir por WhatsApp')
      assert.equal(sellsGoods(category), false)
    }
    assert.equal(vendorWhatsAppLabel('carnes', 'card'), 'Pedir y Recoger')
  })

  it('el pedido no inventa el producto ni la hora por el cliente', () => {
    const vendor = { ...CARNICERIA_FIXTURE, name: 'El Torito Steak House', category: 'comida', products: ['Carnes'] } as const
    assert.equal(
      vendorReservationMessage(vendor),
      'Hola, vi El Torito Steak House en Sigua Online. Quisiera hacer un pedido.'
    )
  })

  it('muestra cómo comprar solo si vende productos y tiene WhatsApp', () => {
    assert.equal(vendorHowToBuy(CARNICERIA_FIXTURE).length, 0)
    assert.equal(vendorHowToBuy({ ...CARNICERIA_FIXTURE, whatsapp: '9999-0000' }).length, 3)
    assert.equal(vendorHowToBuy({ ...FERRETERIA_FIXTURE, whatsapp: '9999-0000' }).length, 0)
  })

  it('no menciona formas de pago que la ficha no tiene', () => {
    const steps = vendorBuySteps({ ...CARNICERIA_FIXTURE, paymentMethods: [] })
    assert.equal(/BAC|efectivo|transferencia|al recoger/i.test(steps.map((step) => step.body).join(' ')), false)
  })

  it('las correcciones van a Sigua Online y nombran la ficha', () => {
    const href = directoryCorrectionHref('Ferretería de Prueba', 'https://sigua-online.com/negocios/ferreteria-de-prueba')
    assert.match(href, new RegExp(`wa\\.me/${MERCADO_DIRECTORY_WHATSAPP}\\?text=`))
    const text = decodeURIComponent(href)
    assert.match(text, /Ferretería de Prueba/)
    assert.match(text, /\/negocios\/ferreteria-de-prueba$/)
  })
})
