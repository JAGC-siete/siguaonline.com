import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { marketOpenStatus, MERCADO_HOURS_ROWS } from '../lib/mercado/market-hours'
import { MERCADO_HOW_IT_WORKS_STEPS } from '../lib/mercado/how-it-works'

describe('mercado San Pablo: horario', () => {
  it('expone filas Lun–Vie, Sáb y Dom', () => {
    assert.equal(MERCADO_HOURS_ROWS.length, 3)
    assert.match(MERCADO_HOURS_ROWS[0]!.hours, /5:00/)
    assert.match(MERCADO_HOURS_ROWS[2]!.hours, /12:00/)
  })

  it('marca abierto un martes a media mañana', () => {
    // 2026-09-15 = Tuesday 10:00 Honduras (UTC-6) → 16:00Z
    const status = marketOpenStatus(new Date('2026-09-15T16:00:00.000Z'))
    assert.equal(status.open, true)
    assert.match(status.label, /abierto/i)
    assert.match(status.label, /San Pablo/)
    assert.match(status.label, /4:00/)
  })

  it('marca cerrado un domingo a las 3 PM', () => {
    // 2026-09-13 = Sunday 15:00 Honduras → 21:00Z
    const status = marketOpenStatus(new Date('2026-09-13T21:00:00.000Z'))
    assert.equal(status.open, false)
    assert.match(status.label, /cerrado/i)
  })

  it('respeta forceClosed aunque el horario diga abierto', () => {
    const status = marketOpenStatus(new Date('2026-09-15T16:00:00.000Z'), {
      forceClosed: true,
    })
    assert.equal(status.open, false)
    assert.match(status.label, /cerrado/i)
  })
})

describe('mercado: cómo funciona', () => {
  it('tiene 3 pasos que sirven para cualquier negocio, no solo para recoger pedidos', () => {
    assert.equal(MERCADO_HOW_IT_WORKS_STEPS.length, 3)
    assert.equal(MERCADO_HOW_IT_WORKS_STEPS[1]!.title, 'Escríbele o llámale')
    assert.equal(/recoge|fila/i.test(JSON.stringify(MERCADO_HOW_IT_WORKS_STEPS)), false)
  })
})

describe('mercado: dominio en los textos', () => {
  it('nombra el dominio de NEXT_PUBLIC_MERCADO_SITE_URL, que es el que abre', async () => {
    // Read once when the module loads, so it is imported here and nowhere else in this file.
    process.env.NEXT_PUBLIC_MERCADO_SITE_URL = 'https://directorio.example.com/'
    const { MERCADO_SEO } = await import('../lib/mercado/home')
    const { MERCADO_CLAIM_AUTHORIZATION_TEXT, MERCADO_INSCRIPTION_AUTHORIZATION_TEXT } = await import(
      '../lib/mercado/inscription-schema'
    )
    assert.equal(MERCADO_SEO.domain, 'directorio.example.com')
    assert.match(MERCADO_INSCRIPTION_AUTHORIZATION_TEXT, /\(directorio\.example\.com\)/)
    assert.match(MERCADO_CLAIM_AUTHORIZATION_TEXT, /\(directorio\.example\.com\)/)
  })
})
