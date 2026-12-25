import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isOpenNow, parseOpeningWindows } from '../lib/mercado/stall-status'

const WEEKDAYS = [1, 2, 3, 4, 5]
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 0]

describe('mercado: horario de texto a tramos', () => {
  it('separa los días con horario distinto y no inventa el domingo', () => {
    assert.deepEqual(parseOpeningWindows('Lun–Vie 7:30–18:00, Sáb 7:30–16:00'), [
      { days: WEEKDAYS, startMin: 450, endMin: 1080 },
      { days: [6], startMin: 450, endMin: 960 },
    ])
  })

  it('Lun–Vie es de lunes a viernes, no los siete días', () => {
    assert.deepEqual(parseOpeningWindows('Lun–Vie 8:00–17:00')?.[0]?.days, WEEKDAYS)
  })

  it('entiende nombres completos, listas, am/pm y doble jornada', () => {
    assert.deepEqual(parseOpeningWindows('Lunes a viernes de 8:00 am a 5:00 pm'), [
      { days: WEEKDAYS, startMin: 480, endMin: 1020 },
    ])
    assert.deepEqual(parseOpeningWindows('Lun, Mié y Vie 9:00-12:00')?.[0]?.days, [1, 3, 5])
    assert.deepEqual(parseOpeningWindows('Lun–Vie 8:00–12:00 y 13:00–17:00'), [
      { days: WEEKDAYS, startMin: 480, endMin: 720 },
      { days: WEEKDAYS, startMin: 780, endMin: 1020 },
    ])
    assert.deepEqual(parseOpeningWindows('Todos los días 8:00–20:00')?.[0]?.days, EVERY_DAY)
    assert.deepEqual(parseOpeningWindows('Dom cerrado, Lun–Sáb 8:00–12:00')?.[0]?.days, [1, 2, 3, 4, 5, 6])
  })

  it('24 horas cubre el día completo', () => {
    assert.deepEqual(parseOpeningWindows('Recepción 24 horas'), [{ days: EVERY_DAY, startMin: 0, endMin: 1440 }])
  })

  it('devuelve null cuando el texto no es claro', () => {
    for (const note of [null, '', '6:00–15:00', 'Lun–Sáb', 'Feriados 8:00–12:00', 'Lun 18:00–6:00', 'Lun 8:00–5:00 pm']) {
      assert.equal(parseOpeningWindows(note), null, String(note))
    }
  })
})

describe('mercado: horario como lo escribe un dueño', () => {
  it('acepta los días en plural', () => {
    assert.deepEqual(parseOpeningWindows('Lunes a sábados 7:00 am – 5:00 pm'), [
      { days: [1, 2, 3, 4, 5, 6], startMin: 420, endMin: 1020 },
    ])
    assert.deepEqual(parseOpeningWindows('Lunes a domingos 8:00–17:00')?.[0]?.days, EVERY_DAY)
    assert.deepEqual(parseOpeningWindows('Lunes a viernes y domingos 8:00–17:00')?.[0]?.days, [1, 2, 3, 4, 5, 0])
    assert.deepEqual(parseOpeningWindows('Lun–Vie 8:00–17:00, sábados 8:00–12:00')?.[1]?.days, [6])
  })

  it('respeta los días cerrados que no contradicen el horario', () => {
    for (const note of ['Lun–Sáb 8:00–17:00, domingo cerrado', 'Lun–Sáb 8:00–17:00 (domingos cerrado)', 'Cerrado domingo, Lun–Sáb 8:00–17:00']) {
      assert.deepEqual(parseOpeningWindows(note)?.map((window) => window.days), [[1, 2, 3, 4, 5, 6]], note)
    }
  })

  it('no publica nada si una parte del texto no se entiende', () => {
    for (const note of [
      'Todos los días excepto domingo 8:00–17:00',
      'Todos los días menos lunes 8:00–17:00',
      'Todos los días 8:00–17:00, domingo cerrado',
      'Abierto 24 horas, domingos cerrado',
      'Lun–Vie 8am–5pm, emergencias 24 horas',
      'Lun–Vie 8am–5pm, atención 24 horas',
      'Lun–Vie 8:00–17:00, Sáb 9am–12m',
      'Lun–Vie 8:00–17:00, Sáb 9am–12m, Dom 8:00–12:00',
      'Lun–Vie 8:00–17:00, sábados medio día',
      'Lun–Vie 8:00–17:00 y fines de semana con cita',
      'Lun–Vie 8:00–12:00 y 1:00–5:00',
      'Lun–Vie 1:00–5:00',
      'Lunes hasta viernes 8:00–17:00',
    ]) {
      assert.equal(parseOpeningWindows(note), null, note)
    }
  })
})

describe('mercado: abierto ahora', () => {
  const note = 'Lun–Vie 7:30–18:00, Sáb 7:30–16:00'

  it('usa la hora de Honduras', () => {
    // 2026-12-23 is a Wednesday; 13:30Z = 7:30 in Honduras.
    assert.equal(isOpenNow(note, new Date('2026-12-23T13:29:00Z')), false)
    assert.equal(isOpenNow(note, new Date('2026-12-23T13:30:00Z')), true)
    assert.equal(isOpenNow(note, new Date('2026-12-24T00:00:00Z')), false)
  })

  it('cierra el sábado a las 4 y no abre el domingo', () => {
    assert.equal(isOpenNow(note, new Date('2026-12-26T21:59:00Z')), true)
    assert.equal(isOpenNow(note, new Date('2026-12-26T22:00:00Z')), false)
    assert.equal(isOpenNow(note, new Date('2026-12-27T16:00:00Z')), false)
  })

  it('sin horario claro no dice ni abierto ni cerrado', () => {
    assert.equal(isOpenNow(null), null)
    assert.equal(isOpenNow('Pregunta en el local'), null)
  })
})
