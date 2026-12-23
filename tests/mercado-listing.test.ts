import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isInSanPabloMarket, vendorLocationLine } from '../lib/mercado/location'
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
