import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  categoryForRubro,
  listingWebsiteUrl,
  SITE_SEARCH_LIMIT,
  siteDraftPatch,
  siteSearchPattern,
  siteToListingDraft,
} from '../lib/mercado/site-listing'
import { mercadoAdminNewFromSitePath } from '../lib/mercado/paths'
import { siguaOriginFrom } from '../lib/mercado/site'
import { VENDOR_ADMIN_COLUMNS, VENDOR_ANON_COLUMNS, publicCardToInsert } from '../lib/mercado/vendors-db'
import { parseCreateVendor } from '../lib/mercado/schema'

const VILLES_LIKE = {
  business: {
    name: "Ville's Essence",
    tagline: 'Decants de perfumes de diseñador, nicho y árabes',
    whatsapp: '+504 8984-3794',
    phone: '+504 8984-3794',
    email: 'dueno@example.com',
    logoUrl: 'https://example.supabase.co/storage/v1/object/public/site-media/logo.webp',
    mapsQuery: 'Siguatepeque',
  },
  blocks: [{ kind: 'hero', headline: 'Perfumes', subheadline: 'Otra descripción más larga' }],
}

describe('ficha de Sigua Online desde una página de Webycitas', () => {
  it('copia lo público de la página y deja vacío lo que falta', () => {
    const draft = siteToListingDraft(VILLES_LIKE, 'perfumeria')
    assert.deepEqual(draft, {
      name: "Ville's Essence",
      category: 'belleza',
      description: 'Decants de perfumes de diseñador, nicho y árabes',
      whatsapp: '+504 8984-3794',
      phone: '',
      logoUrl: 'https://example.supabase.co/storage/v1/object/public/site-media/logo.webp',
      address: '',
      hoursNote: '',
    })
    assert.equal(JSON.stringify(draft).includes('dueno@example.com'), false)
  })

  it('con dirección y un producto, el borrador pasa la validación de una ficha', () => {
    const draft = siteToListingDraft(VILLES_LIKE, 'perfumeria')
    const parsed = parseCreateVendor({ ...draft, address: 'Barrio El Centro, Siguatepeque', products: ['Decants'] })
    assert.equal(parsed.success, true)
  })

  it('arma el horario desde el bloque de horario y lo omite si no cabe', () => {
    const rows = [
      { label: 'Lun a vie', value: '8:00 a 5:00' },
      { label: 'Sáb', value: '8:00 a 12:00' },
    ]
    assert.equal(
      siteToListingDraft({ blocks: [{ kind: 'hours', title: 'Horario', rows }] }, null).hoursNote,
      'Lun a vie: 8:00 a 5:00, Sáb: 8:00 a 12:00'
    )
    const long = Array.from({ length: 8 }, (_, i) => ({ label: `Día ${i}`, value: '8:00 a 5:00 de la tarde' }))
    assert.equal(siteToListingDraft({ blocks: [{ kind: 'hours', title: 'Horario', rows: long }] }, null).hoursNote, '')
  })

  it('usa el subtítulo de la portada si no hay lema y tolera páginas raras', () => {
    const noTagline = { business: { name: 'Tienda' }, blocks: [{ kind: 'hero', subheadline: 'Todo para tu casa y tu negocio' }] }
    assert.equal(siteToListingDraft(noTagline, null).description, 'Todo para tu casa y tu negocio')
    assert.deepEqual(siteToListingDraft({ blocks: 'nada', business: { name: 42 } } as never, 'otro'), {
      name: '',
      category: '',
      description: '',
      whatsapp: '',
      phone: '',
      logoUrl: '',
      address: '',
      hoursNote: '',
    })
  })

  it('no copia un logo relativo ni un teléfono distinto mal escrito', () => {
    const draft = siteToListingDraft({ business: { logoUrl: '/logo.png', whatsapp: '9999-1111', phone: '2773-0000' } }, null)
    assert.equal(draft.logoUrl, '')
    assert.equal(draft.phone, '2773-0000')
  })

  it('sugiere la categoría más cercana al rubro', () => {
    assert.equal(categoryForRubro('clinica'), 'salud')
    assert.equal(categoryForRubro('mercadito'), 'abarrotes')
    assert.equal(categoryForRubro('papeleria'), '')
    assert.equal(categoryForRubro(null), '')
  })

  it('el enlace a la página solo se guarda si es https', () => {
    assert.equal(listingWebsiteUrl('https://villesessence.com/'), 'https://villesessence.com/')
    assert.equal(listingWebsiteUrl('http://localhost:3000/p/ville'), null)
    assert.equal(listingWebsiteUrl(`https://${'a'.repeat(300)}.com`), null)
  })

  it('traer datos de la página no pisa la categoría ni borra lo que ya tiene la ficha', () => {
    const patch = siteDraftPatch(siteToListingDraft(VILLES_LIKE, 'perfumeria'))
    assert.equal('category' in patch, false)
    assert.equal('address' in patch, false)
    assert.equal(patch.whatsapp, '+504 8984-3794')
  })
})

describe('enlace entre ficha y sitio', () => {
  it('el público ve el enlace, pero no el sitio de origen', () => {
    assert.match(VENDOR_ANON_COLUMNS, /\bwebsite_url\b/)
    assert.doesNotMatch(VENDOR_ANON_COLUMNS, /\bsite_id\b/)
    assert.match(VENDOR_ADMIN_COLUMNS, /\bsite_id\b/)
  })

  it('la ficha guarda el sitio y el enlace que le pasa el servidor', () => {
    const row = publicCardToInsert({
      name: 'X',
      slug: 'x',
      description: 'Descripción de prueba',
      category: 'belleza',
      products: [],
      paymentMethods: [],
      gallery: [],
      status: 'active',
      featured: false,
      siteId: '41167660-d051-4c8b-a6f6-6fc6a0adccc5',
      websiteUrl: 'https://villesessence.com/',
    })
    assert.equal(row.site_id, '41167660-d051-4c8b-a6f6-6fc6a0adccc5')
    assert.equal(row.website_url, 'https://villesessence.com/')
    assert.equal(publicCardToInsert({ ...row, name: 'Y', slug: 'y', description: 'Otra descripción', category: 'belleza', products: [], paymentMethods: [], gallery: [], status: 'active', featured: false }).site_id, null)
  })

  it('la migración solo deja leer el enlace y nadie más que el servidor lo escribe', () => {
    const sql = readFileSync('supabase/migrations/20261229150000_mercado_vendor_site_link.sql', 'utf8')
    assert.match(sql, /GRANT SELECT \(website_url\) ON public\.mercado_vendors TO anon;/)
    assert.doesNotMatch(sql, /GRANT (UPDATE|INSERT)|GRANT SELECT \([^)]*site_id/)
    assert.match(sql, /UNIQUE INDEX[\s\S]*\(site_id\)/)
  })

  it('el botón del admin de Webycitas abre el admin de Sigua Online', () => {
    assert.equal(
      mercadoAdminNewFromSitePath('41167660-d051-4c8b-a6f6-6fc6a0adccc5'),
      '/app/mercado/fichas/nueva?site=41167660-d051-4c8b-a6f6-6fc6a0adccc5'
    )
    const saved = process.env.NEXT_PUBLIC_MERCADO_SITE_URL
    process.env.NEXT_PUBLIC_MERCADO_SITE_URL = ''
    assert.equal(siguaOriginFrom('http://localhost:3033'), 'http://sigua.localhost:3033')
    process.env.NEXT_PUBLIC_MERCADO_SITE_URL = 'https://sigua-online.humanosisu.net/'
    assert.equal(siguaOriginFrom('https://webycitas.humanosisu.net'), 'https://sigua-online.humanosisu.net')
    process.env.NEXT_PUBLIC_MERCADO_SITE_URL = saved
  })
})

describe('buscar páginas de Webycitas desde Nueva ficha', () => {
  it('busca el texto tal cual: % y _ no son comodines', () => {
    assert.equal(siteSearchPattern('ville'), '%ville%')
    assert.equal(siteSearchPattern('100%_off'), '%100\\%\\_off%')
    assert.equal(siteSearchPattern(undefined), '%%')
    assert.equal(siteSearchPattern('x'.repeat(200)).length, 62)
  })

  it('el endpoint pide super_admin, filtra en la base y pone tope', () => {
    const source = readFileSync('pages/api/sigua/admin/mercado/site-search.ts', 'utf8')
    assert.match(source, /requireSuperAdmin\(req, res, 'mercado\.site_search', 'mercado'\)/)
    assert.match(source, /\.eq\('status', 'published'\)/)
    assert.match(source, /\.is\('mercado_vendors', null\)/)
    assert.match(source, /\.limit\(SITE_SEARCH_LIMIT\)/)
    assert.equal(SITE_SEARCH_LIMIT, 20)
  })
})
