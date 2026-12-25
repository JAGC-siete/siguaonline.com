import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CARNICERIA_FIXTURE, FERRETERIA_FIXTURE, PATIO_FIXTURE } from './fixtures/vendors'
import {
  mercadoDirectoryJsonLd,
  mercadoVendorBreadcrumbJsonLd,
  mercadoVendorJsonLd,
  schemaTelephone,
  vendorSchemaType,
} from '../lib/mercado/jsonld'
import {
  clampMetaDescription,
  mercadoHomeDescription,
  mercadoHomeTitle,
  mercadoVendorDescription,
  mercadoVendorTitle,
} from '../lib/mercado/meta'

describe('mercado: JSON-LD de perfil', () => {
  it('marca el comedor como Restaurant anidado en el Mercado San Pablo', () => {
    const jsonLd = mercadoVendorJsonLd(PATIO_FIXTURE)
    assert.equal(jsonLd['@type'], 'Restaurant')
    assert.equal(jsonLd.name, 'Comedor El Patio')
    assert.equal(jsonLd.address.addressLocality, 'Siguatepeque')
    assert.equal(jsonLd.geo?.latitude, 14.597778)
    assert.equal(jsonLd.containedInPlace?.['@type'], 'ShoppingCenter')
    assert.equal(jsonLd.containedInPlace?.name, 'Mercado Municipal San Pablo')
    assert.match(jsonLd.containedInPlace?.['@id'] ?? '', /\/mercado-san-pablo#mercado$/)
    assert.match(jsonLd.url, /\/negocios\/comedor-el-patio$/)
    assert.ok(!('telephone' in jsonLd))
    assert.equal(jsonLd.openingHoursSpecification?.[0]?.opens, '06:00')
    assert.equal(jsonLd.openingHoursSpecification?.[0]?.closes, '15:00')
    assert.equal(jsonLd.makesOffer?.length, 5)
    assert.equal(jsonLd.paymentAccepted, 'Efectivo, Transferencias BAC')
    assert.ok(!('acceptedPaymentMethod' in jsonLd))
  })

  it('un negocio fuera del mercado publica solo lo suyo', () => {
    const jsonLd = mercadoVendorJsonLd(FERRETERIA_FIXTURE)
    assert.equal(jsonLd['@type'], 'HardwareStore')
    assert.equal(jsonLd.telephone, '+50427730000')
    assert.equal(jsonLd.address.streetAddress, 'Barrio El Centro, frente al parque')
    assert.equal(jsonLd.address.addressLocality, 'Siguatepeque')
    assert.deepEqual(jsonLd.geo, { '@type': 'GeoCoordinates', latitude: 14.6, longitude: -87.83 })
    assert.equal(jsonLd.hasMap, 'https://www.google.com/maps/search/?api=1&query=14.6%2C-87.83')
    assert.equal(/San Pablo|mercado-san-pablo|14\.597778/.test(JSON.stringify(jsonLd)), false)
    assert.equal(/containedInPlace|paymentAccepted|availability|aggregateRating|priceRange/.test(JSON.stringify(jsonLd)), false)
    assert.equal(jsonLd.makesOffer?.[0]?.itemOffered['@type'], 'Product')

    assert.equal(jsonLd.openingHoursSpecification?.length, 2)
    assert.deepEqual(
      jsonLd.openingHoursSpecification?.map((entry) => [entry.opens, entry.closes]),
      [['07:30', '18:00'], ['07:30', '16:00']]
    )
    assert.equal(jsonLd.openingHoursSpecification?.some((entry) => entry.dayOfWeek.includes('Sunday')), false)
  })

  it('sin dirección ni coordenadas no inventa ubicación', () => {
    const jsonLd = mercadoVendorJsonLd({
      ...FERRETERIA_FIXTURE,
      address: null,
      latitude: null,
      longitude: null,
      products: [],
    })
    assert.equal(/streetAddress|geo|hasMap|makesOffer/.test(JSON.stringify(jsonLd)), false)
  })

  it('un puesto con coordenadas propias usa las suyas', () => {
    const jsonLd = mercadoVendorJsonLd({ ...PATIO_FIXTURE, latitude: 14.5, longitude: -87.8 })
    assert.equal(jsonLd.geo?.latitude, 14.5)
    assert.match(jsonLd.hasMap ?? '', /query=14\.5%2C-87\.8$/)
    assert.equal(jsonLd.containedInPlace?.['@type'], 'ShoppingCenter')
  })

  it('un servicio ofrece Service y el tipo sigue al rubro', () => {
    const jsonLd = mercadoVendorJsonLd({ ...FERRETERIA_FIXTURE, category: 'salud' })
    assert.equal(jsonLd['@type'], 'MedicalBusiness')
    assert.equal(jsonLd.makesOffer?.[0]?.itemOffered['@type'], 'Service')
    assert.equal(vendorSchemaType('belleza'), 'BeautySalon')
    assert.equal(vendorSchemaType('hospedaje'), 'Hotel')
  })

  it('arma la ruta inicio, categoría y negocio', () => {
    const crumbs = mercadoVendorBreadcrumbJsonLd(FERRETERIA_FIXTURE).itemListElement
    assert.deepEqual(crumbs.map((crumb) => crumb.position), [1, 2, 3])
    assert.match(crumbs[1]!.item, /\/categoria\/ferreterias$/)
    assert.match(crumbs[2]!.item, /\/negocios\/ferreteria-de-prueba$/)
    assert.equal(
      mercadoVendorBreadcrumbJsonLd({ ...FERRETERIA_FIXTURE, category: 'otros' }).itemListElement.length,
      2
    )
  })

  it('no inventa teléfono si el WhatsApp no está publicado', () => {
    assert.equal(schemaTelephone(null), undefined)
    assert.equal(schemaTelephone('9999-0000'), '+50499990000')
  })

  it('elige GroceryStore para verduras', () => {
    assert.equal(vendorSchemaType('verduras'), 'GroceryStore')
  })

  it('la home es un WebSite con la lista de negocios, no un ShoppingCenter', () => {
    const jsonLd = mercadoDirectoryJsonLd([PATIO_FIXTURE, CARNICERIA_FIXTURE])
    const [site, list] = jsonLd['@graph']
    assert.equal(site['@type'], 'WebSite')
    assert.equal(site.name, 'Mercado Digital de Siguatepeque')
    assert.equal(list['@type'], 'ItemList')
    assert.equal(list.itemListElement.length, 2)
    assert.equal(list.itemListElement[0]?.position, 1)
    assert.equal(mercadoDirectoryJsonLd([])['@graph'][1].itemListElement.length, 0)
  })
})

describe('mercado: metadata', () => {
  it('acorta meta a 155 y arma title de específico a general', () => {
    assert.equal(
      mercadoHomeTitle(),
      'Negocios en Siguatepeque | Mercado Digital de Siguatepeque'
    )
    assert.ok(mercadoHomeTitle().length <= 76)
    assert.ok(mercadoHomeDescription().length <= 155)
    assert.equal(mercadoHomeDescription().endsWith('…'), false)
    assert.match(mercadoHomeDescription(), /Siguatepeque/)
    assert.match(mercadoHomeDescription(), /WhatsApp/)
    assert.ok(clampMetaDescription('x'.repeat(200)).length <= 155)
    assert.equal(clampMetaDescription('uno dos tres cuatro', 12), 'uno dos…')
  })

  it('titula cada ficha con rubro y ciudad sin repetirlos', () => {
    assert.equal(
      mercadoVendorTitle({ name: 'Comedor El Patio', category: 'comida' }),
      'Comedor El Patio: Restaurante en Siguatepeque | Sigua Online'
    )
    assert.equal(
      mercadoVendorTitle({ name: 'Ferretería El Carmen', category: 'ferreteria' }),
      'Ferretería El Carmen en Siguatepeque | Sigua Online'
    )
    assert.equal(
      mercadoVendorTitle({ name: 'Sonrident Siguatepeque', category: 'salud' }),
      'Sonrident Siguatepeque: Salud | Sigua Online'
    )
    assert.equal(
      mercadoVendorTitle({ name: 'Distribuidora y Comercial Los Tres Hermanos', category: 'abarrotes' }),
      'Distribuidora y Comercial Los Tres Hermanos: Abarrotes en Siguatepeque'
    )
  })

  it('describe la ficha con rubro, ciudad y solo los datos que tiene', () => {
    const full = mercadoVendorDescription(FERRETERIA_FIXTURE)
    assert.match(full, /^Ferretería en Siguatepeque\. Herramientas/)
    assert.ok(full.length <= 155)
    assert.equal(/WhatsApp|recoge/i.test(full), false)

    const short = mercadoVendorDescription({ ...FERRETERIA_FIXTURE, description: 'Ferretería de Siguatepeque.' })
    assert.equal(short, 'Ferretería de Siguatepeque. Dirección: Barrio El Centro, frente al parque. Tel. 2773-0000.')

    const long = mercadoVendorDescription({ ...FERRETERIA_FIXTURE, description: 'palabra '.repeat(40) })
    assert.ok(long.length <= 155)
    assert.match(long, /Siguatepeque.*palabra…$/)
  })
})
