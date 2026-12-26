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

  it('home muestra las categorías antes que los negocios, salvo al buscar, y no trae datos de ejemplo', () => {
    const home = readFileSync(join(process.cwd(), 'pages/sigua/index.tsx'), 'utf8')
    const negocios = home.indexOf('id="negocios"')
    const before = home.indexOf('{!searching && categoriesSection}')
    const after = home.indexOf('{searching && <div')
    assert.match(home, /id="categorias"/)
    assert.ok(before > 0)
    assert.ok(before < negocios)
    assert.ok(negocios < after)
    assert.match(home, /MERCADO_HOME_COPY.directoryTitle/)
    assert.match(home, /MERCADO_HOME_COPY.emptyDirectory/)
    assert.match(home, /<h1[^>]*>\{MERCADO_HOME_COPY\.h1\}/)
    // The footer links here.
    assert.match(home, /id="como-funciona-negocios"/)
    assert.match(home, /id="como-comprar"/)
    assert.match(home, /id="mercado-search"/)
    assert.match(home, /id="mercado-san-pablo"/)
    assert.equal(home.includes('mercado-header-search'), false)
    assert.equal(/PREVIEW|SearchHints|FEATURED_GROUPS/.test(home), false)
    assert.match(home, /styles\.categoryStrip/)
    assert.match(home, /mercadoCategoryPath\(key\)/)
    assert.match(MERCADO_HOME_COPY.h1, /Negocios en Siguatepeque/)
  })

  it('invita a registrarse con el mismo texto en header, pie y llamados', () => {
    const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')
    const cta = read('components/mercado/InscriptionCta.tsx')
    const footer = read('components/mercado/MercadoFooter.tsx')
    assert.match(cta, /MERCADO_REGISTER_LABEL = 'Registra tu negocio gratis'/)
    assert.equal(cta.match(/\{MERCADO_REGISTER_LABEL\}/g)?.length, 3)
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

  it('el estado del Mercado San Pablo va en su sección, no sobre todo el directorio', () => {
    const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')
    assert.equal(/marketOpenStatus|MarketStatus/.test(read('components/mercado/MercadoPublicShell.tsx')), false)
    const home = read('pages/sigua/index.tsx')
    const panel = home.slice(home.indexOf('const sanPabloPanel'), home.indexOf('  return (\n    <>'))
    assert.ok(panel.includes('<SanPabloMarketStatus />'))
    assert.equal(home.split('<SanPabloMarketStatus />').length, 2)
    // The panel shows in its own section, or in the results of a search for the market.
    assert.equal(home.split('{sanPabloPanel}').length, 3)
    assert.match(home, /\{sanPabloSearch && <div className="mb-6">\{sanPabloPanel\}<\/div>\}/)
    assert.match(home, /id="mercado-san-pablo"[^>]*>\s*\{sanPabloPanel\}/)
  })

  it('el precio del Destacado se lee en la inscripción, no en la portada', () => {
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
    assert.equal(css.includes('.headerSearch'), false)
    assert.match(css, /\.hero\s*\{[^}]*position:\s*sticky/)
    assert.match(css, /\.homeHero\s*\{[^}]*position:\s*relative/)
    const home = readFileSync(join(process.cwd(), 'pages/sigua/index.tsx'), 'utf8')
    assert.match(home, /styles\.homeHero\b/)
    assert.equal(/styles\.hero\b/.test(home), false)
    assert.match(css, /top:\s*var\(--mercado-chrome-h\)/)
    assert.match(css, /\.homeSection\s*\{[^}]*scroll-margin-top/)
    assert.match(css, /\.searchHints\s*\{[^}]*max-height/)
    assert.match(css, /\.categoryStrip\s*\{[^}]*overflow-x:\s*auto/)
    assert.match(css, /\.categoryIcon\s*\{[^}]*border-radius:\s*999px/)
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
