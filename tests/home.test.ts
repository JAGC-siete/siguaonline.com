import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { DEMO_LOCAL_COPY, WEBYCITAS_PRICING_PACKS, formatLempiras, parseDemoLocalLead } from '../lib/magnet/demo-local'
import {
  HOME_FAQ,
  HOME_FAQ_PENDING,
  HOME_RECOMMENDED_PLAN,
  modularExample,
  parseHondurasPhone,
  webycitasWhatsAppHref,
  yearlyAmount,
  yearlySaving,
} from '../lib/magnet/home'
import { homeFaqSchema, homeServiceSchema, webycitasRobots, webycitasSitemap } from '../lib/magnet/home-seo'

describe('home de Webycitas', () => {
  it('el selector anual cobra 10 meses y coincide con la tabla de la oferta', () => {
    assert.deepEqual(
      WEBYCITAS_PRICING_PACKS.map((pack) => [formatLempiras(pack.monthly), formatLempiras(yearlyAmount(pack.monthly))]),
      [
        ['L. 375', 'L. 3,750'],
        ['L. 250', 'L. 2,500'],
        ['L. 1,250', 'L. 12,500'],
      ]
    )
    assert.equal(yearlySaving(375), 750)
    assert.equal(modularExample('monthly'), 'Ejemplo: página + reservas = L. 625/mes')
    assert.equal(modularExample('yearly'), 'Ejemplo: página + reservas = L. 6,250/año')
  })

  it('recomienda un plan que existe', () => {
    assert.ok(WEBYCITAS_PRICING_PACKS.some((pack) => pack.id === HOME_RECOMMENDED_PLAN))
  })

  it('acepta solo WhatsApp hondureño de 8 dígitos', () => {
    assert.equal(parseHondurasPhone('98765432'), '9876 5432')
    assert.equal(parseHondurasPhone('+504 9876-5432'), '9876 5432')
    assert.equal(parseHondurasPhone('2234 5678'), '2234 5678')
    assert.equal(parseHondurasPhone('1234 5678'), null)
    assert.equal(parseHondurasPhone('9876543'), null)
    assert.equal(parseHondurasPhone('+1 555 123 4567'), null)
  })

  it('el botón de WhatsApp abre wa.me con el mensaje escrito', () => {
    const href = webycitasWhatsAppHref()
    assert.match(href, /^https:\/\/wa\.me\/\d*\?text=/)
    assert.match(decodeURIComponent(href), /Hola, quiero información sobre mi página con Webycitas/)
  })

  it('FAQPage no publica respuestas pendientes', () => {
    const schema = homeFaqSchema()
    const answered = HOME_FAQ.filter((item) => item.answer !== HOME_FAQ_PENDING)
    assert.equal(schema?.mainEntity.length, answered.length)
    assert.ok(!JSON.stringify(schema).includes(HOME_FAQ_PENDING))
  })

  it('Service publica sus ofertas en HNL', () => {
    const offers = homeServiceSchema().offers
    assert.equal(offers.length, 3)
    assert.ok(offers.every((offer) => offer.priceCurrency === 'HNL'))
    assert.deepEqual(offers.map((offer) => offer.price), [375, 250, 1250])
  })

  it('el correo es opcional, pero si viene debe ser válido', () => {
    const base = {
      ownerName: 'Ana López',
      businessName: 'Barbería Ana',
      phone: '9876 5432',
      rubro: 'barberia',
      city: 'Siguatepeque',
      services: ['landing'],
      consent: true,
    }
    const without = parseDemoLocalLead(base)
    assert.ok(without.success)
    if (without.success) assert.equal(without.data.email, undefined)

    const blank = parseDemoLocalLead({ ...base, email: '   ' })
    assert.ok(blank.success)
    if (blank.success) assert.equal(blank.data.email, undefined)

    const valid = parseDemoLocalLead({ ...base, email: 'Ana@Example.com' })
    assert.ok(valid.success)
    if (valid.success) assert.equal(valid.data.email, 'ana@example.com')

    assert.equal(parseDemoLocalLead({ ...base, email: 'ana@' }).success, false)
  })

  it('robots.txt apunta al sitemap con la URL completa', () => {
    const robots = webycitasRobots()
    assert.match(robots, /^Sitemap: https?:\/\/[^/\s]+\/sitemap\.xml$/m)
    assert.match(robots, /Disallow: \/api\//)
  })

  it('el sitemap lista las páginas públicas y deja fuera los ejemplos', () => {
    const xml = webycitasSitemap()
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    assert.deepEqual(locs, ['/', '/privacidad', '/terminos'])
    assert.doesNotMatch(xml, /ejemplos/)
  })

  it('título y descripción caben en el resultado de Google', () => {
    assert.ok(DEMO_LOCAL_COPY.seo.title.length <= 65)
    assert.ok(DEMO_LOCAL_COPY.seo.description.length <= 160)
    assert.match(DEMO_LOCAL_COPY.seo.title, /Honduras/)
  })
})
