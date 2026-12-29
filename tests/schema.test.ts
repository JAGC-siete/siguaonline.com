import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEMO_LOCAL_COPY,
  DEMO_LOCAL_SERVICES,
  WEBYCITAS_MODULE_PRICES,
  WEBYCITAS_PRICES,
  WEBYCITAS_PRICING_PACKS,
  webycitasYearlyNote,
  parseDemoLocalLead,
} from '../lib/magnet/demo-local'
import { parseLandingLead } from '../lib/landings/lead-schema'
import { INQUIRIES_API_PATH, LEADS_API_PATH, MAGNET_PATH } from '../lib/landings/paths'

describe('contratos públicos', () => {
  it('magnet vive en / y APIs sin company_id', () => {
    assert.equal(MAGNET_PATH, '/')
    assert.equal(LEADS_API_PATH, '/api/leads')
    assert.equal(INQUIRIES_API_PATH, '/api/inquiries')
  })

  it('parsea un lead del magnet', () => {
    const parsed = parseDemoLocalLead({
      ownerName: 'Ana Pérez',
      businessName: 'Barbería El Corte',
      email: 'ana@example.com',
      phone: '3222-6773',
      rubro: 'barberia',
      city: 'Tegucigalpa',
      services: ['landing', 'booking'],
      consent: true,
    })
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.equal(parsed.data.email, 'ana@example.com')
      assert.deepEqual(parsed.data.services, ['landing', 'booking'])
    }
  })

  it('retail fuerza landing y quita booking; conserva inventory/accounting', () => {
    const parsed = parseDemoLocalLead({
      ownerName: 'Chepe',
      businessName: 'Mercadito Don Chepe',
      email: 'chepe@example.com',
      phone: '32226773',
      rubro: 'mercadito',
      city: 'Comayagüela',
      services: ['landing', 'booking', 'inventory', 'accounting'],
      consent: true,
    })
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.deepEqual(parsed.data.services, ['landing', 'inventory', 'accounting'])
    }
  })

  it('acepta inventory y accounting en rubro de servicio', () => {
    const parsed = parseDemoLocalLead({
      ownerName: 'Ana Pérez',
      businessName: 'Barbería El Corte',
      email: 'ana@example.com',
      phone: '3222-6773',
      rubro: 'barberia',
      city: 'Tegucigalpa',
      services: ['landing', 'booking', 'accounting'],
      consent: true,
    })
    assert.equal(parsed.success, true)
    if (parsed.success) {
      assert.deepEqual(parsed.data.services, ['landing', 'booking', 'accounting'])
    }
  })

  it('acepta los cinco servicios y retail conserva crm', () => {
    const base = {
      ownerName: 'Chepe',
      businessName: 'Mercadito Don Chepe',
      email: 'chepe@example.com',
      phone: '32226773',
      city: 'Comayagüela',
      services: ['landing', 'booking', 'inventory', 'accounting', 'crm'],
      consent: true,
    }
    const service = parseDemoLocalLead({ ...base, rubro: 'barberia' })
    assert.equal(service.success, true)
    if (service.success) {
      assert.deepEqual(service.data.services, ['landing', 'booking', 'inventory', 'accounting', 'crm'])
    }
    const retail = parseDemoLocalLead({ ...base, rubro: 'mercadito' })
    assert.equal(retail.success, true)
    if (retail.success) {
      assert.deepEqual(retail.data.services, ['landing', 'inventory', 'accounting', 'crm'])
    }
  })

  it('inquiry de site pide slug o landingId y contacto', () => {
    const parsed = parseLandingLead({
      slug: 'barberia-el-corte-4f8a',
      fullName: 'Luis',
      phone: '9999-1111',
      consent: true,
    })
    assert.equal(parsed.success, true)
  })

  it('publica precios en Lempiras para packs y módulos', () => {
    assert.match(WEBYCITAS_MODULE_PRICES.landing, /L\.\s*375/)
    for (const service of ['booking', 'inventory', 'accounting'] as const) {
      assert.equal(WEBYCITAS_MODULE_PRICES[service], '+ L. 250/mes')
    }
    assert.deepEqual(
      WEBYCITAS_PRICING_PACKS.map((pack) => pack.priceLabel),
      ['L. 375', '+ L. 250', 'L. 1,250']
    )
    assert.match(DEMO_LOCAL_COPY.pricing.title, /lempiras/i)
    assert.match(DEMO_LOCAL_COPY.seo.description, /L\.\s*375/)
  })

  it('el pago anual vale 10 meses y dice el ahorro en lempiras', () => {
    assert.equal(webycitasYearlyNote(1250), 'o L. 12,500 al año: te ahorras L. 2,500')
    assert.deepEqual(
      WEBYCITAS_PRICING_PACKS.map((pack) => pack.yearlyNote),
      [
        'o L. 3,750 al año: te ahorras L. 750',
        'o L. 2,500 al año por módulo: te ahorras L. 500',
        'o L. 12,500 al año: te ahorras L. 2,500',
      ]
    )
    // Everything included costs less than the page and the four modules apart.
    assert.ok(WEBYCITAS_PRICES.allInMonthly < WEBYCITAS_PRICES.pageMonthly + 4 * WEBYCITAS_PRICES.moduleMonthly)
  })

  it('el CRM es un servicio del formulario con precio de módulo', () => {
    assert.equal(WEBYCITAS_MODULE_PRICES.crm, '+ L. 250/mes')
    assert.ok(DEMO_LOCAL_COPY.offer.steps.some((step) => step.title === 'Clientes (CRM)'))
    assert.equal(DEMO_LOCAL_COPY.form.services.crmTitle, 'Clientes (CRM)')
    assert.equal((DEMO_LOCAL_SERVICES as readonly string[]).includes('crm'), true)
  })

  it('hero lidera con más clientes en la web, nombra Maps y la marca es Webycitas', () => {
    assert.match(DEMO_LOCAL_COPY.hero.headline, /más clientes.*en la web/i)
    assert.match(DEMO_LOCAL_COPY.hero.subheadlineFeatures, /Google Maps/)
    assert.match(DEMO_LOCAL_COPY.seo.title, /Webycitas/)
    assert.match(DEMO_LOCAL_COPY.form.consent, /Webycitas/)
    assert.equal(DEMO_LOCAL_COPY.offer.steps[0].title, 'Página web')
    assert.equal(DEMO_LOCAL_COPY.offer.steps[1].title, 'Perfil de Empresa en Google Maps')
    assert.equal(DEMO_LOCAL_COPY.offer.steps[2].title, 'Reservas en línea')
  })
})
