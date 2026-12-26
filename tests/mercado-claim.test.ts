import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  CLAIM_REFUSAL_MESSAGE,
  applicationToVendorDraft,
  claimRefusal,
  claimReviewPath,
  listedDataSources,
  ownerConfirmationColumns,
  vendorUpdateBody,
  vendorUpdateColumns,
  type ClaimApplication,
} from '../lib/mercado/claims'
import { mercadoClaimPath } from '../lib/mercado/paths'
import { parseCreateVendor, parseUpdateVendor, updateVendorSchema } from '../lib/mercado/schema'

const LISTING = '00000000-0000-4000-8000-000000000001'
const OTHER_LISTING = '00000000-0000-4000-8000-000000000002'

const claim: ClaimApplication = { claim_vendor_id: LISTING, vendor_id: null, status: 'received' }
const listing = { id: LISTING, is_unclaimed: true }

describe('mercado: reclamo de una ficha', () => {
  it('abre la inscripción con el negocio ya elegido', () => {
    assert.equal(mercadoClaimPath('ferreteria-el-carmen'), '/inscripcion?negocio=ferreteria-el-carmen')
  })

  it('la revisión del operador lleva la ficha y la solicitud', () => {
    assert.equal(claimReviewPath(LISTING, 'abc'), `/app/mercado/fichas/${LISTING}?reclamo=abc`)
  })

  it('se puede aprobar si es de esa ficha, sigue abierto y la ficha no tiene dueño', () => {
    assert.equal(claimRefusal(claim, listing, false), null)
    assert.equal(claimRefusal({ ...claim, status: 'reviewed' }, listing, false), null)
  })

  it('se niega en cada caso prohibido', () => {
    const cases = [
      ['missing', null, listing, false],
      ['not_a_claim', { ...claim, claim_vendor_id: null }, listing, false],
      ['other_listing', { ...claim, claim_vendor_id: OTHER_LISTING }, listing, false],
      ['already_approved', { ...claim, status: 'approved' }, listing, false],
      ['already_approved', { ...claim, vendor_id: LISTING }, listing, false],
      ['rejected', { ...claim, status: 'rejected' }, listing, false],
      ['listing_taken', claim, { ...listing, is_unclaimed: false }, false],
      ['listing_linked', claim, listing, true],
    ] as const
    for (const [expected, application, vendor, linked] of cases) {
      assert.equal(claimRefusal(application, vendor, linked), expected)
      assert.ok(CLAIM_REFUSAL_MESSAGE[expected].length > 20, expected)
    }
  })
})

describe('mercado: guardar una ficha', () => {
  const saved = parseCreateVendor({
    name: 'Ferretería de Prueba',
    category: 'ferreteria',
    description: 'Herramientas y materiales de construcción.',
    phone: '2773-0000',
    products: ['Herramientas'],
    whatsapp: '',
    address: '  ',
    hoursNote: '',
    stallLocation: '',
    logoUrl: '',
    contactEmail: '',
    latitude: null,
    longitude: null,
    isUnclaimed: true,
  })
  assert.ok(saved.success)
  const payload = saved.data

  it('un campo vacío viaja como null y borra la columna', () => {
    const body = JSON.parse(JSON.stringify(vendorUpdateBody(payload, true)))
    const parsed = parseUpdateVendor(body)
    assert.ok(parsed.success)
    const columns = vendorUpdateColumns(parsed.data)
    for (const column of [
      'whatsapp',
      'address',
      'hours_note',
      'stall_location',
      'logo_url',
      'contact_email',
      'latitude',
      'longitude',
    ]) {
      assert.equal(columns[column], null, column)
    }
    assert.equal(columns.phone, '2773-0000')
    assert.deepEqual(columns.payment_methods, [])
  })

  it('solo escribe las columnas que llegaron', () => {
    assert.deepEqual(vendorUpdateColumns({ address: 'Barrio El Centro' }), { address: 'Barrio El Centro' })
  })

  it('todo campo editable tiene columna', () => {
    const withOwnRules = ['featured', 'isUnclaimed', 'vipExpiresAt', 'vipNotes']
    const fields = Object.keys(updateVendorSchema.shape).filter((field) => !withOwnRules.includes(field))
    const everything = Object.fromEntries(fields.map((field) => [field, null]))
    assert.equal(Object.keys(vendorUpdateColumns(everything as never)).length, fields.length)
  })

  it('no toca de quién es la ficha si el operador no lo cambió', () => {
    assert.equal('isUnclaimed' in vendorUpdateBody(payload, true), false)
    assert.equal(vendorUpdateBody({ ...payload, isUnclaimed: false }, true).isUnclaimed, false)
    assert.deepEqual(ownerConfirmationColumns(true, undefined), {})
    assert.deepEqual(ownerConfirmationColumns(false, false), {})
  })

  it('confirmar pone la fecha; quitar la confirmación la borra y desliga el acceso', () => {
    const now = new Date('2026-12-24T15:00:00.000Z')
    assert.deepEqual(ownerConfirmationColumns(true, false, now), {
      is_unclaimed: false,
      claimed_at: '2026-12-24T15:00:00.000Z',
    })
    assert.deepEqual(ownerConfirmationColumns(false, true, now), {
      is_unclaimed: true,
      claimed_at: null,
      auth_user_id: null,
    })
  })
})

describe('mercado: ficha nueva desde una solicitud', () => {
  const draft = applicationToVendorDraft({
    business_name: 'Pulpería Lupita',
    whatsapp: '9999-0000',
    stall_number: 'Barrio Abajo, frente a la escuela',
  })

  it('usa solo lo que escribió el dueño', () => {
    assert.equal(draft.address, 'Barrio Abajo, frente a la escuela')
    assert.equal('stallLocation' in draft, false)
    assert.equal('hoursNote' in draft, false)
    assert.equal(draft.category, '')
    assert.equal(draft.description, '')
    assert.deepEqual(draft.products, [])
  })

  it('copia categoría, descripción y horario cuando la solicitud los trae', () => {
    const full = applicationToVendorDraft({
      business_name: 'Pulpería Lupita',
      whatsapp: '9999-0000',
      stall_number: 'Barrio Abajo',
      category: 'abarrotes',
      description: 'Pulpería de barrio en Siguatepeque.',
      hours_note: 'Lun–Dom 6:00–20:00',
    })
    assert.equal(full.category, 'abarrotes')
    assert.equal(full.description, 'Pulpería de barrio en Siguatepeque.')
    assert.equal(full.hoursNote, 'Lun–Dom 6:00–20:00')
  })

  it('no se publica hasta que el operador complete rubro, descripción y un producto', () => {
    const category = { category: 'abarrotes' }
    const description = { description: 'Pulpería de barrio en Siguatepeque.' }
    const products = { products: ['Abarrotes'] }
    assert.equal(parseCreateVendor(draft).success, false)
    assert.equal(parseCreateVendor({ ...draft, ...description, ...products }).success, false)
    assert.equal(parseCreateVendor({ ...draft, ...category, ...products }).success, false)
    const noProduct = parseCreateVendor({ ...draft, ...category, ...description })
    assert.equal(noProduct.success, false)
    assert.match(noProduct.error?.issues[0]?.message ?? '', /al menos 1 producto/)

    const complete = parseCreateVendor({ ...draft, ...category, ...description, ...products })
    assert.ok(complete.success)
    assert.equal(complete.data.hoursNote, undefined)
    assert.equal(complete.data.stallLocation, undefined)
    assert.equal(complete.data.featured, false)
    assert.deepEqual(complete.data.paymentMethods, [])
  })
})

describe('mercado: fuentes de los datos', () => {
  it('traduce el campo, da vuelta la fecha y solo enlaza http(s)', () => {
    assert.deepEqual(
      listedDataSources([
        { field: 'phone', url: 'https://example.com/contacto', checked_on: '2026-12-23' },
        { field: 'hours', url: 'javascript:alert(1)', checked_on: 'ayer' },
        { field: 'menu', url: 'no es un enlace' },
        { url: 'https://example.com' },
        null,
      ]),
      [
        { field: 'Teléfono', url: 'https://example.com/contacto', checkedOn: '23/12/2026' },
        { field: 'Horario', url: null, checkedOn: null },
        { field: 'menu', url: null, checkedOn: null },
      ]
    )
    assert.deepEqual(listedDataSources(null), [])
    assert.deepEqual(listedDataSources('[]'), [])
  })
})
