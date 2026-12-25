import { describe, it, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import {
  VENDOR_ANON_COLUMNS,
  findActiveVendorFromDb,
  listActiveVendorsFromDb,
  sortVendorsForDirectory,
  vendorRowToPublicCard,
  type VendorRow,
} from '../lib/mercado/vendors-db'
import {
  vendorReadyForPickupMessage,
  vendorReservationMessage,
} from '../lib/mercado/whatsapp'
import { VENDOR_APPLICATION_STATUSES } from '../lib/mercado/inscription-schema'

const baseRow: VendorRow = {
  id: '00000000-0000-4000-8000-000000000001',
  application_id: null,
  name: 'Carnicería La Esquina',
  slug: 'carniceria-la-esquina',
  description: 'Cortes frescos en el pasillo de carnes del mercado.',
  category: 'carnes',
  whatsapp: '9999-1111',
  phone: null,
  status: 'active',
  logo_url: '/mercado/carniceria-la-esquina-local.png',
  stall_location: 'Pasillo carnes, local 3',
  address: null,
  latitude: null,
  longitude: null,
  hours_note: 'Lun–Sáb 6:00–14:00',
  featured: true,
  is_unclaimed: false,
  products: ['Lomo', 'Costilla', 'Molida'],
  payment_methods: ['efectivo', 'transferencia_bac'],
  gallery: [{ src: '/mercado/carniceria-la-esquina-cortes.png', alt: 'Cortes' }],
}

describe('mercado: vendors-db mapping', () => {
  it('mapea fila DB a tarjeta pública', () => {
    const card = vendorRowToPublicCard(baseRow)
    assert.ok(card)
    assert.equal(card?.slug, 'carniceria-la-esquina')
    assert.equal(card?.featured, true)
    assert.equal(card?.gallery.length, 1)
    assert.deepEqual(card?.paymentMethods, ['efectivo', 'transferencia_bac'])
  })

  it('no inventa productos, pagos ni contacto que la ficha no tiene', () => {
    const card = vendorRowToPublicCard({
      ...baseRow,
      whatsapp: null,
      phone: '2773-2429',
      products: [],
      payment_methods: [],
      hours_note: null,
      is_unclaimed: true,
    })
    assert.equal(card?.whatsapp, null)
    assert.equal(card?.phone, '2773-2429')
    assert.deepEqual(card?.products, [])
    assert.deepEqual(card?.paymentMethods, [])
    assert.equal(card?.hoursNote, null)
    assert.equal(card?.isUnclaimed, true)
  })

  it('el público nunca pide fuentes, correo ni solicitud del dueño', () => {
    assert.equal(/data_sources|contact_email|application_id|auth_user_id/.test(VENDOR_ANON_COLUMNS), false)
  })

  it('ordena destacados primero', () => {
    const a = vendorRowToPublicCard({ ...baseRow, featured: false, name: 'Zeta' })!
    const b = vendorRowToPublicCard({ ...baseRow, featured: true, name: 'Alfa', slug: 'alfa' })!
    const sorted = sortVendorsForDirectory([a, b])
    assert.equal(sorted[0]?.name, 'Alfa')
  })
})

describe('mercado: lectura pública con la base caída', () => {
  const failingDatabase = (t: TestContext) => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://supabase.test'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test'
    t.mock.method(console, 'error', () => {})
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'base caída' }, { status: 400 }))
  }

  it('lanza el error para que la última página buena siga publicada', async (t) => {
    failingDatabase(t)
    await assert.rejects(listActiveVendorsFromDb(), /base caída/)
    await assert.rejects(findActiveVendorFromDb('carniceria-la-esquina'), /base caída/)
  })

  it('un build con base caída falla, para no publicar el directorio vacío', async (t) => {
    failingDatabase(t)
    process.env.NEXT_PHASE = 'phase-production-build'
    t.after(() => delete process.env.NEXT_PHASE)
    await assert.rejects(listActiveVendorsFromDb(), /base caída/)
  })

  it('un build sin base configurada sí termina', async (t) => {
    failingDatabase(t)
    process.env.NEXT_PHASE = 'phase-production-build'
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    t.after(() => delete process.env.NEXT_PHASE)
    assert.deepEqual(await listActiveVendorsFromDb(), [])
    assert.equal(await findActiveVendorFromDb('carniceria-la-esquina'), null)
  })
})

describe('mercado: whatsapp pickup templates', () => {
  it('incluye hint de perecedero en carnes', () => {
    const msg = vendorReservationMessage({
      name: 'Carnicería La Esquina',
      stallLocation: 'Pasillo carnes',
      products: ['Lomo'],
      category: 'carnes',
    })
    assert.match(msg, /vengo de sigua-online\.com/i)
    assert.match(msg, /reservar|pedir/i)
    assert.match(msg, /corte/i)
  })

  it('plantilla listo para recoger', () => {
    const msg = vendorReadyForPickupMessage({
      name: 'Carnicería La Esquina',
      stallLocation: 'Pasillo carnes',
    })
    assert.match(msg, /listo/i)
    assert.match(msg, /BAC/i)
  })
})

describe('mercado: application statuses', () => {
  it('incluye approved y reviewed', () => {
    assert.ok(VENDOR_APPLICATION_STATUSES.includes('approved'))
    assert.ok(VENDOR_APPLICATION_STATUSES.includes('reviewed'))
  })
})
