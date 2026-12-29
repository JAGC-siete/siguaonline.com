import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MERCADO_GEO, MERCADO_HOME_COPY, MERCADO_SEO, SAN_PABLO_MARKET } from '../lib/mercado/home'
import { isPublicMercadoRoute, mercadoHomePath, mercadoVendorPath } from '../lib/mercado/paths'
import { vendorReservationHref, vendorWhatsAppHref } from '../lib/mercado/whatsapp'
import { mercadoStaticSrc } from '../lib/mercado/assets'
import { CARNICERIA_FIXTURE } from './fixtures/vendors'

describe('mercado: shell público', () => {
  it('sirve el directorio en / y las fichas en /negocios', () => {
    assert.equal(mercadoHomePath(), '/')
    assert.equal(mercadoVendorPath('comedor-el-patio'), '/negocios/comedor-el-patio')
    assert.equal(isPublicMercadoRoute('/'), true)
    assert.equal(isPublicMercadoRoute('/inscripcion'), true)
    assert.equal(isPublicMercadoRoute('/negocios/comedor-el-patio'), true)
    assert.equal(isPublicMercadoRoute('/mercado-san-pablo'), true)
    assert.equal(isPublicMercadoRoute('/app/mercado'), false)
    assert.equal(isPublicMercadoRoute('/mercaderia'), false)
  })

  it('cache-bustea png de /mercado para no heredar un 308 viejo', () => {
    assert.equal(mercadoStaticSrc('/mercado/dona-marta.png'), '/mercado/dona-marta.png?v=2')
    assert.equal(mercadoStaticSrc('/otro.png'), '/otro.png')
  })

  it('home sigue el orden del brief y no trae datos de ejemplo', () => {
    const home = readFileSync(join(process.cwd(), 'pages/sigua/index.tsx'), 'utf8')
    const order = ['id="negocios"', 'id="categorias"', 'id="para-duenos"', 'id="como-funciona"', 'id="por-que"', 'id="mercado-san-pablo"', 'id="planes"', 'id="cierre-titulo"']
    const positions = order.map((marker) => home.indexOf(marker))
    positions.forEach((position, index) => assert.ok(position > 0, order[index]))
    assert.deepEqual([...positions].sort((x, y) => x - y), positions)
    assert.equal(home.match(/<h1/g)?.length, 1)
    assert.match(home, /<h1[^>]*>\{MERCADO_HOME_COPY\.h1\}/)
    assert.match(home, /MERCADO_HOME_COPY.directoryTitle/)
    assert.match(home, /MERCADO_HOME_COPY.emptyDirectory/)
    // The footer of the other pages links here.
    assert.match(home, /id: 'como-funciona-negocios'/)
    assert.match(home, /id: 'como-comprar'/)
    assert.match(home, /id="mercado-search"/)
    assert.equal(/PREVIEW|SearchHints|FEATURED_GROUPS/.test(home), false)
    assert.match(home, /mercadoCategoryPath\(key\)/)
    assert.equal(MERCADO_HOME_COPY.h1, 'Mira qué ofrece Siguatepeque')
    assert.equal(MERCADO_HOME_COPY.directoryTitle, 'Negocios en Siguatepeque')
  })

  it('invita a registrarse con el mismo texto en header, pie y llamados', () => {
    const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')
    const cta = read('components/mercado/InscriptionCta.tsx')
    const footer = read('components/mercado/MercadoFooter.tsx')
    assert.match(cta, /MERCADO_REGISTER_LABEL = 'Registra tu negocio gratis'/)
    assert.equal(cta.match(/\{MERCADO_REGISTER_LABEL\}/g)?.length, 2)
    assert.match(read('components/mercado/VendorLanding.tsx'), /\{MERCADO_REGISTER_LABEL\}/)
    assert.match(footer, /\{MERCADO_REGISTER_LABEL\}/)
    assert.equal(footer.includes('MercadoInscriptionHeaderLink'), false)
    assert.match(read('components/mercado/mercado.module.css'), /\.headerCta\s*\{[^}]*min-height:\s*2\.75rem/)
  })

  it('shell navega Negocios → Categorías → Mercado San Pablo', () => {
    const shell = readFileSync(join(process.cwd(), 'components/mercado/MercadoPublicShell.tsx'), 'utf8')
    assert.equal(shell.includes('headerSearch'), false)
    assert.equal(shell.includes('mercado-header-search'), false)
    const negocios = shell.indexOf("homeAnchor('negocios')")
    const categorias = shell.indexOf("homeAnchor('categorias')")
    const sanPablo = shell.indexOf('mercadoV2HomePath()')
    assert.ok(negocios > 0)
    assert.ok(negocios < categorias)
    assert.ok(categorias < sanPablo)
  })

  it('el Mercado San Pablo va en su sección y responde a quien lo busca', () => {
    const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')
    assert.equal(/marketOpenStatus|MarketStatus/.test(read('components/mercado/MercadoPublicShell.tsx')), false)
    const home = read('pages/sigua/index.tsx')
    assert.match(home, /id="mercado-san-pablo"/)
    assert.match(home, /MERCADO_GEO\.mapsUrl/)
    assert.match(home, /\{sanPabloSearch && /)
  })

  it('el precio del Destacado sale de un solo lugar: la portada lo lee de MERCADO_PRESENCE_PLAN_COPY', () => {
    assert.match(readFileSync(join(process.cwd(), 'pages/sigua/index.tsx'), 'utf8'), /featured: MERCADO_PRESENCE_PLAN_COPY\.featured_vip/)
    for (const path of [
      'pages/sigua/index.tsx',
      'components/mercado/InscriptionCta.tsx',
      'components/mercado/MercadoFooter.tsx',
    ]) {
      assert.equal(readFileSync(join(process.cwd(), path), 'utf8').includes('1,500'), false, path)
    }
  })

  it('la portada del inicio se va al bajar; la de los sitios de clientes sigue fija', () => {
    const css = readFileSync(join(process.cwd(), 'components/mercado/mercado.module.css'), 'utf8')
    assert.match(css, /\.hero\s*\{[^}]*position:\s*sticky/)
    const home = readFileSync(join(process.cwd(), 'components/mercado/sigua-home.module.css'), 'utf8')
    assert.match(home, /\.hero\s*\{[^}]*position:\s*relative/)
    assert.match(home, /\.header\s*\{[^}]*position:\s*sticky/)
    assert.match(home, /scroll-margin-top/)
  })
})

describe('mercado: marca y WhatsApp', () => {
  it('usa la marca nueva y deja San Pablo como lugar dentro del sitio', () => {
    assert.equal(MERCADO_SEO.name, 'Sigua Online')
    assert.equal(MERCADO_SEO.title, 'Negocios en Siguatepeque | Sigua Online')
    assert.equal(SAN_PABLO_MARKET.name, 'Mercado Municipal San Pablo')
    assert.equal(MERCADO_SEO.domain, 'sigua-online.com')
    assert.equal(/San Pablo|Municipal/.test(MERCADO_SEO.title + MERCADO_SEO.description), false)
    assert.match(SAN_PABLO_MARKET.addressLine, /Plaza la Amistad/)
    assert.match(MERCADO_GEO.howToArrive, /Escenario al Aire Libre/)
    assert.equal(MERCADO_GEO.latitude, 14.597778)
    assert.equal(MERCADO_GEO.longitude, -87.831111)
  })

  it('arma wa.me sin inventar el número y nombra el sitio', () => {
    const href = vendorWhatsAppHref('9999-0000', 'Comedor El Patio')
    assert.match(href, /^https:\/\/wa\.me\/50499990000\?text=/)
    assert.match(href, /sigua-online\.com/)
  })

  it('escribe al WhatsApp del negocio y dice dónde lo vio el cliente', () => {
    const href = vendorReservationHref({ ...CARNICERIA_FIXTURE, whatsapp: '9999-0000' }) ?? ''
    assert.match(href, /wa\.me\/50499990000\?text=/)
    assert.match(decodeURIComponent(href), /en Sigua Online\. Quisiera hacer un pedido\.$/)
  })
})
