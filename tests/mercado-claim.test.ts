import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mercadoClaimPath } from '../lib/mercado/paths'

describe('mercado: reclamo de una ficha', () => {
  it('abre la inscripción con el negocio ya elegido', () => {
    assert.equal(mercadoClaimPath('ferreteria-el-carmen'), '/inscripcion?negocio=ferreteria-el-carmen')
  })
})
