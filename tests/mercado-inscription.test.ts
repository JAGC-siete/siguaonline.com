import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  looksLikeInscriptionBot,
  mercadoInscriptionFieldErrors,
  mercadoInscriptionHelpHref,
  mercadoInscriptionToApplicationRow,
  mercadoPresencePlanAdminLabel,
  mercadoPresencePlanNotifyLabel,
  parseMercadoInscription,
  MERCADO_CLAIM_AUTHORIZATION_TEXT,
  MERCADO_CLAIM_UNAVAILABLE_MESSAGE,
  MERCADO_INSCRIPTION_AUTHORIZATION_TEXT,
  MERCADO_PLAN_FEATURES,
  MERCADO_PLAN_PAYMENT_NOTE,
  MERCADO_PRESENCE_PLAN_COPY,
} from '../lib/mercado/inscription-schema'
import {
  buildMercadoInscriptionNotification,
  MERCADO_INSCRIPTION_NOTIFY_DEFAULT,
  mercadoInscriptionNotifyEmail,
} from '../lib/mercado/inscription-email'
import {
  MERCADO_APPLICATIONS_ADMIN_API_PATH,
  MERCADO_APPLICATIONS_ADMIN_PATH,
  MERCADO_INSCRIPTION_API_PATH,
  mercadoInscriptionPath,
} from '../lib/mercado/paths'
import { decodeJpeg } from '../lib/mercado/decode-jpeg'
import { MAX_PHOTO_BYTES } from '../lib/mercado/photos'
import { isReservedVendorSlug } from '../lib/mercado/slug'
import { parseCreateVendor } from '../lib/mercado/schema'
import { sortVendorsForDirectory } from '../lib/mercado/vendors-db'
import { CARNICERIA_FIXTURE, PATIO_FIXTURE } from './fixtures/vendors'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const valid = {
  stallNumber: 'Pasillo 1, local 8',
  merchantName: 'Carmen López',
  businessName: 'Comedor El Patio',
  whatsapp: '9999-0000',
  category: 'comida' as const,
  description: 'Caldo de res y tortillas hechas a mano.',
  presencePlan: 'basic' as const,
  authorized: true as const,
}

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64')

describe('mercado: solicitud de registro de local', () => {
  it('acepta el camino feliz básico', () => {
    const parsed = parseMercadoInscription(valid)
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    assert.equal(parsed.data.presencePlan, 'basic')
    assert.equal(parsed.data.authorized, true)
    assert.equal(parsed.data.whatsapp, '9999-0000')
  })

  it('acepta el camino feliz Destacado', () => {
    const parsed = parseMercadoInscription({ ...valid, presencePlan: 'featured_vip' })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    assert.equal(parsed.data.presencePlan, 'featured_vip')
    const row = mercadoInscriptionToApplicationRow(parsed.data, new Date('2026-09-18T18:00:00.000Z'))
    assert.equal(row.presence_plan, 'featured_vip')
    assert.equal(row.whatsapp, '9999-0000')
    assert.equal(row.status, 'received')
    assert.equal(row.authorization_text, MERCADO_INSCRIPTION_AUTHORIZATION_TEXT)
    assert.equal('website' in row, false)
    assert.equal('authorized' in row, false)
  })

  it('rechaza sin WhatsApp', () => {
    const parsed = parseMercadoInscription({ ...valid, whatsapp: '' })
    assert.equal(parsed.success, false)
    if (!parsed.success) {
      assert.match(mercadoInscriptionFieldErrors(parsed.error).whatsapp ?? '', /WhatsApp/)
    }
  })

  it('rechaza WhatsApp sin dígitos suficientes', () => {
    for (const whatsapp of ['abc-defg', '9999-000', '99990-0001', '9999-0001 / 9999-0002']) {
      const parsed = parseMercadoInscription({ ...valid, whatsapp })
      assert.equal(parsed.success, false, whatsapp)
      if (!parsed.success) {
        assert.match(mercadoInscriptionFieldErrors(parsed.error).whatsapp ?? '', /un solo WhatsApp con sus 8 dígitos/)
      }
    }
  })

  it('rechaza sin autorización', () => {
    const missing = parseMercadoInscription({
      stallNumber: valid.stallNumber,
      merchantName: valid.merchantName,
      businessName: valid.businessName,
      whatsapp: valid.whatsapp,
      presencePlan: valid.presencePlan,
    })
    assert.equal(missing.success, false)

    const denied = parseMercadoInscription({ ...valid, authorized: false })
    assert.equal(denied.success, false)
    if (!denied.success) {
      assert.match(mercadoInscriptionFieldErrors(denied.error).authorized ?? '', /Autoriza la publicación/)
    }
  })

  it('rechaza plan inválido', () => {
    const parsed = parseMercadoInscription({ ...valid, presencePlan: 'vip' })
    assert.equal(parsed.success, false)
    if (!parsed.success) {
      assert.match(mercadoInscriptionFieldErrors(parsed.error).presencePlan ?? '', /Elige un plan/)
    }
  })

  it('descarta campos extra y no exige website', () => {
    const parsed = parseMercadoInscription({
      ...valid,
      featured: true,
      photoUrl: 'https://example.com/a.jpg',
      website: '',
    })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    assert.equal('featured' in parsed.data, false)
    assert.equal('photoUrl' in parsed.data, false)
  })

  it('pide dirección o ubicación, en la ciudad o en el mercado, hasta 120 caracteres', () => {
    const empty = parseMercadoInscription({ ...valid, stallNumber: '  ' })
    assert.equal(empty.success, false)
    if (!empty.success) {
      assert.match(mercadoInscriptionFieldErrors(empty.error).stallNumber ?? '', /dirección o ubicación/)
    }

    const city = parseMercadoInscription({ ...valid, stallNumber: 'Barrio El Centro, frente al parque' })
    assert.equal(city.success, true)
    assert.equal(parseMercadoInscription({ ...valid, stallNumber: 'a'.repeat(120) }).success, true)

    const long = parseMercadoInscription({ ...valid, stallNumber: 'a'.repeat(121) })
    assert.equal(long.success, false)
    if (!long.success) {
      assert.match(mercadoInscriptionFieldErrors(long.error).stallNumber ?? '', /120 caracteres/)
    }
  })

  it('claimSlug es opcional y se valida como slug de ficha', () => {
    const absent = parseMercadoInscription(valid)
    assert.equal(absent.success, true)
    if (absent.success) assert.equal(absent.data.claimSlug, undefined)

    const claim = parseMercadoInscription({ ...valid, claimSlug: 'ferreteria-el-carmen' })
    assert.equal(claim.success, true)
    if (claim.success) assert.equal(claim.data.claimSlug, 'ferreteria-el-carmen')

    for (const claimSlug of ['', 'x', 'Con espacios', '../admin', 'inscripcion', null, 7, ['a']]) {
      const parsed = parseMercadoInscription({ ...valid, claimSlug })
      assert.equal(parsed.success, false, JSON.stringify(claimSlug))
      if (parsed.success) continue
      const message = mercadoInscriptionFieldErrors(parsed.error).claimSlug
      assert.equal(message, MERCADO_CLAIM_UNAVAILABLE_MESSAGE)
      assert.equal(/slug/i.test(message), false)
    }
  })

  it('un reclamo guarda la ficha que resolvió el servidor; un registro normal, ninguna', () => {
    const receivedAt = new Date('2026-12-24T18:00:00.000Z')
    const vendorId = '3f0e8a52-6f0a-4a54-9d5c-0f6b7f1f2a11'

    const normal = parseMercadoInscription({ ...valid, claim_vendor_id: vendorId, claimVendorId: vendorId })
    assert.equal(normal.success, true)
    if (!normal.success) return
    const normalRow = mercadoInscriptionToApplicationRow(normal.data, receivedAt)
    assert.equal(normalRow.claim_vendor_id, null)
    assert.equal(normalRow.authorization_text, MERCADO_INSCRIPTION_AUTHORIZATION_TEXT)

    const claim = parseMercadoInscription({ ...valid, claimSlug: 'ferreteria-el-carmen' })
    assert.equal(claim.success, true)
    if (!claim.success) return
    const claimRow = mercadoInscriptionToApplicationRow(claim.data, receivedAt, vendorId)
    assert.equal(claimRow.claim_vendor_id, vendorId)
    assert.equal(claimRow.authorization_text, MERCADO_CLAIM_AUTHORIZATION_TEXT)
    assert.equal(claimRow.status, 'received')
    assert.equal('vendor_id' in claimRow, false)
    assert.equal('claimSlug' in claimRow, false)
  })

  it('un negocio nuevo trae categoría y descripción; un reclamo no las necesita', () => {
    const { category: _category, description: _description, ...bare } = valid
    const missing = parseMercadoInscription({ ...bare, category: '', description: ' ', whatsapp: '' })
    assert.equal(missing.success, false)
    if (!missing.success) {
      // All at once: the owner must not find new errors after fixing the first ones.
      const fields = mercadoInscriptionFieldErrors(missing.error)
      assert.match(fields.category ?? '', /Elige la categoría/)
      assert.match(fields.description ?? '', /Cuenta en una o dos frases/)
      assert.ok(fields.whatsapp)
    }

    const claim = parseMercadoInscription({ ...bare, category: '', description: '', claimSlug: 'ferreteria-el-carmen' })
    assert.equal(claim.success, true)
    if (!claim.success) return
    const row = mercadoInscriptionToApplicationRow(claim.data, new Date('2026-12-26T18:00:00.000Z'))
    assert.equal(row.category, null)
    assert.equal(row.description, null)
    assert.equal(row.hours_note, null)
    assert.deepEqual(row.photo_paths, [])
  })

  it('acepta hasta 4 fotos y la fila guarda rutas, nunca la imagen', () => {
    const four = parseMercadoInscription({ ...valid, hoursNote: 'Lun–Sáb 6:00–15:00', photos: Array(4).fill(JPEG) })
    assert.equal(four.success, true)
    if (!four.success) return
    const row = mercadoInscriptionToApplicationRow(four.data, new Date(), null, ['carpeta/1.jpg'])
    assert.deepEqual(row.photo_paths, ['carpeta/1.jpg'])
    assert.equal(row.hours_note, 'Lun–Sáb 6:00–15:00')
    assert.equal(row.category, 'comida')
    assert.equal(JSON.stringify(row).includes(JPEG), false)

    const five = parseMercadoInscription({ ...valid, photos: Array(5).fill(JPEG) })
    assert.equal(five.success, false)
    if (!five.success) assert.match(mercadoInscriptionFieldErrors(five.error).photos ?? '', /hasta 4 fotos/)
  })

  it('solo pasa un JPEG de verdad, diga lo que diga quien lo envía', () => {
    assert.ok(decodeJpeg(JPEG))
    for (const other of ['', 'no es base64', '<svg onload=alert(1)>', '\x89PNG\r\n', 'GIF89a']) {
      assert.equal(decodeJpeg(Buffer.from(other).toString('base64')), null, other)
    }
    const heavy = Buffer.alloc(MAX_PHOTO_BYTES + 1)
    heavy.set([0xff, 0xd8, 0xff])
    assert.equal(decodeJpeg(heavy.toString('base64')), null)
  })

  it('las fotos anónimas van al bucket privado y solo el operador las publica', () => {
    const publicApi = readFileSync(join(process.cwd(), 'pages/api/sigua/mercado/inscriptions.ts'), 'utf8')
    assert.match(publicApi, /MERCADO_APPLICATION_PHOTOS_BUCKET/)
    assert.equal(publicApi.includes('MERCADO_STORAGE_BUCKET'), false)

    const publish = readFileSync(join(process.cwd(), 'pages/api/sigua/admin/mercado/application-photo.ts'), 'utf8')
    assert.ok(publish.indexOf('requireSuperAdmin(req') < publish.indexOf('createMercadoAdminClient()'))
    assert.match(publish, /photo_paths\.includes\(path\)/)

    const migration = readFileSync(
      join(process.cwd(), 'supabase/migrations/20261226180000_mercado_application_details.sql'),
      'utf8'
    )
    assert.match(migration, /'mercado-solicitudes', 'mercado-solicitudes', false/)
    assert.equal(/CREATE POLICY|GRANT/i.test(migration), false)
  })

  it('el correo trae los datos nuevos y avisa si una foto no se guardó', () => {
    const parsed = parseMercadoInscription({ ...valid, hoursNote: 'Lun–Sáb 6:00–15:00', photos: [JPEG, JPEG] })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    const mail = (photosSaved: number) =>
      buildMercadoInscriptionNotification({ inscription: parsed.data, receivedAt: new Date(), photosSaved }).html
    assert.match(mail(2), /Comida/)
    assert.match(mail(2), /Caldo de res y tortillas/)
    assert.match(mail(2), /Lun–Sáb 6:00–15:00/)
    assert.equal(mail(2).includes('no se guardaron'), false)
    assert.match(mail(1), /1 de 2\. Las demás no se guardaron/)
  })

  it('rechaza nombre de local corto', () => {
    const parsed = parseMercadoInscription({ ...valid, businessName: 'A' })
    assert.equal(parsed.success, false)
  })

  it('un honeypot lleno parece bot y uno vacío no', () => {
    const clean = parseMercadoInscription(valid)
    assert.equal(clean.success, true)
    if (clean.success) assert.equal(looksLikeInscriptionBot(clean.data), false)

    const bot = parseMercadoInscription({ ...valid, website: 'http://spam.example' })
    assert.equal(bot.success, true)
    if (bot.success) assert.equal(looksLikeInscriptionBot(bot.data), true)
  })

  it('el correo de aviso incluye WhatsApp, plan y autorización, sin hablar de pago', () => {
    const basic = parseMercadoInscription(valid)
    assert.equal(basic.success, true)
    if (!basic.success) return

    const mail = buildMercadoInscriptionNotification({
      inscription: basic.data,
      receivedAt: new Date('2026-09-17T20:00:00.000Z'),
    })

    assert.match(mail.subject, /Solicitud de registro de negocio/)
    assert.match(mail.subject, /Comedor El Patio/)
    assert.match(mail.subject, /Pasillo 1, local 8/)
    assert.ok(mail.html.includes('Carmen López'))
    assert.ok(mail.html.includes('9999-0000'))
    assert.ok(mail.html.includes('Básico'))
    assert.ok(mail.html.includes('autorizó publicar'))
    assert.ok(mail.html.includes('pendiente de revisión'))
    assert.ok(mail.html.includes('/app/mercado/solicitudes'))
    assert.equal(/crear perfil|contraseña|pagado|pago recibido/i.test(mail.html), false)

    const vipParsed = parseMercadoInscription({ ...valid, presencePlan: 'featured_vip' })
    assert.equal(vipParsed.success, true)
    if (!vipParsed.success) return
    const vipMail = buildMercadoInscriptionNotification({
      inscription: vipParsed.data,
      receivedAt: new Date('2026-09-17T20:00:00.000Z'),
    })
    assert.match(vipMail.html, /Destacado, L\. 1,500 al año/)
    assert.equal(/VIP|sticker/.test(vipMail.html), false)
    assert.equal(/pagado|cobro registrado|pago recibido/i.test(vipMail.html), false)
    assert.match(mercadoPresencePlanNotifyLabel('featured_vip'), /no hay ningún pago registrado/)
  })

  it('el correo de un reclamo nombra la ficha y la enlaza', () => {
    const parsed = parseMercadoInscription({
      ...valid,
      businessName: 'Ferretería Carmen e Hijos',
      stallNumber: 'Barrio El Centro',
      claimSlug: 'ferreteria-el-carmen',
    })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    const mail = buildMercadoInscriptionNotification({
      inscription: parsed.data,
      receivedAt: new Date('2026-12-24T18:00:00.000Z'),
      claim: { name: 'Ferretería El Carmen', slug: 'ferreteria-el-carmen' },
    })
    assert.equal(mail.subject, 'Reclamo de ficha — Ferretería El Carmen (lo pide Carmen López)')
    assert.ok(mail.html.includes('Ferretería El Carmen'))
    assert.ok(mail.html.includes('Ferretería Carmen e Hijos'))
    assert.match(mail.html, /href="https?:\/\/[^"]+\/negocios\/ferreteria-el-carmen"/)
    assert.ok(mail.html.includes('Dirección o ubicación'))
    assert.match(mail.html, /La ficha no ha cambiado/)
    assert.equal(/Puesto \/ pasillo/.test(mail.html), false)
  })

  it('el correo escapa lo que escribió el visitante, con y sin reclamo', () => {
    const attack = '<img src=x onerror=alert(1)>'
    const parsed = parseMercadoInscription({
      ...valid,
      businessName: attack,
      merchantName: '<script>alert(2)</script>',
      stallNumber: '"><a href="https://evil.example">Local 1</a>',
      whatsapp: '9999-0000<b>',
    })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    for (const claim of [null, { name: attack, slug: 'ferreteria-el-carmen' }]) {
      const { html } = buildMercadoInscriptionNotification({
        inscription: parsed.data,
        receivedAt: new Date('2026-12-24T18:00:00.000Z'),
        claim,
      })
      assert.equal(/<img|<script|<b>|<a href="https:\/\/evil/i.test(html), false)
      assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
    }
  })

  it('el asunto queda en una sola línea', () => {
    const parsed = parseMercadoInscription({ ...valid, businessName: 'Comedor\r\nBcc: x@example.com' })
    assert.equal(parsed.success, true)
    if (!parsed.success) return
    const { subject } = buildMercadoInscriptionNotification({
      inscription: parsed.data,
      receivedAt: new Date('2026-12-24T18:00:00.000Z'),
    })
    assert.equal(/[\r\n]/.test(subject), false)
  })

  it('acota el texto de autorización y no arrastra el typo del papel', () => {
    assert.equal(MERCADO_PRESENCE_PLAN_COPY.basic.title, 'Básico')
    assert.equal(MERCADO_PRESENCE_PLAN_COPY.basic.price, 'Gratis')
    assert.equal(MERCADO_PRESENCE_PLAN_COPY.featured_vip.title, 'Destacado')
    assert.equal(MERCADO_PRESENCE_PLAN_COPY.featured_vip.price, 'L. 1,500 al año')
    for (const text of [MERCADO_INSCRIPTION_AUTHORIZATION_TEXT, MERCADO_CLAIM_AUTHORIZATION_TEXT]) {
      assert.match(text, /sigua-online\.com/)
      assert.equal(/oficial|Municipal/i.test(text), false)
      // Same limits as the CHECK on mercado_vendor_applications.authorization_text.
      assert.ok(text.length >= 20)
      assert.ok(text.length <= 500)
    }
    assert.match(MERCADO_CLAIM_AUTHORIZATION_TEXT, /es mío o que su dueño me autorizó/)
    const schemaSource = readFileSync(join(process.cwd(), 'lib/mercado/inscription-schema.ts'), 'utf8')
    assert.equal(schemaSource.includes('promociones rtas'), false)
  })

  it('la comparación de planes no promete más de lo que hace el directorio', () => {
    assert.match(mercadoPresencePlanAdminLabel('featured_vip'), /^Destacado/)
    const copy = [
      ...MERCADO_PLAN_FEATURES.map((feature) => feature.text),
      MERCADO_PLAN_PAYMENT_NOTE,
      ...Object.values(MERCADO_PRESENCE_PLAN_COPY).flatMap((plan) => [plan.title, plan.price]),
    ].join(' ')
    assert.equal(
      /garant|google|insignia|sello|sticker|estad[ií]stica|reporte|m[aá]s ventas|m[aá]s clientes|primer lugar|VIP/i.test(copy),
      false
    )
    assert.match(MERCADO_PLAN_PAYMENT_NOTE, /no se cobra nada/)
    assert.match(MERCADO_PLAN_PAYMENT_NOTE, /WhatsApp después de revisar/)

    // The only difference between plans is the order, and the directory list really does it.
    const onlyFeatured = MERCADO_PLAN_FEATURES.filter((feature) => !feature.basic)
    assert.equal(onlyFeatured.length, 1)
    assert.match(onlyFeatured[0]?.text ?? '', /sale antes que los del plan Básico/)
    assert.ok(MERCADO_PLAN_FEATURES.every((feature) => feature.featured_vip))
    const sorted = sortVendorsForDirectory([
      { ...CARNICERIA_FIXTURE, name: 'A básico', featured: false },
      { ...PATIO_FIXTURE, name: 'Z destacado', featured: true },
    ])
    assert.deepEqual(sorted.map((vendor) => vendor.name), ['Z destacado', 'A básico'])
  })

  it('la ayuda va al WhatsApp del directorio con el mensaje codificado', () => {
    assert.equal(mercadoInscriptionHelpHref('Hola & adiós'), 'https://wa.me/50432226773?text=Hola%20%26%20adi%C3%B3s')
  })

  it('reserva inscripcion para el formulario y deja el API en rutas públicas', () => {
    assert.equal(mercadoInscriptionPath(), '/inscripcion')
    assert.equal(isReservedVendorSlug('inscripcion'), true)
    assert.equal(isReservedVendorSlug('solicitud'), true)
    assert.equal(
      parseCreateVendor({
        name: 'Puesto',
        category: 'otros',
        description: 'Descripción de al menos diez caracteres.',
        whatsapp: '9999-0000',
        slug: 'inscripcion',
      }).success,
      false
    )
    assert.equal(MERCADO_INSCRIPTION_API_PATH, '/api/mercado/inscriptions')
    assert.equal(MERCADO_APPLICATIONS_ADMIN_PATH, '/app/mercado/solicitudes')
    assert.equal(MERCADO_APPLICATIONS_ADMIN_API_PATH, '/api/admin/mercado/applications')
  })

  it('el POST público no enrolla planilla ni crea vendor y persiste WhatsApp, plan y autorización', () => {
    const handler = readFileSync(join(process.cwd(), 'pages/api/sigua/mercado/inscriptions.ts'), 'utf8')
    assert.equal(handler.includes('marketing_leads'), false)
    assert.equal(handler.includes('enrollPublicToolLead'), false)
    assert.equal(handler.includes("from('vendors')"), false)
    assert.equal(handler.includes("from('leads')"), false)
    assert.match(handler, /VENDOR_APPLICATIONS_TABLE/)
    assert.match(handler, /mercadoInscriptionToApplicationRow/)
    assert.match(handler, /sizeLimit: '6mb'/)
    assert.match(handler, /Solicitud recibida/)
    assert.equal(handler.includes('applicationId,'), true)
    assert.equal(/json\(\{[\s\S]*presencePlan/.test(handler), false)
  })

  it('el POST público resuelve el reclamo en el servidor y nunca escribe en la ficha', () => {
    const handler = readFileSync(join(process.cwd(), 'pages/api/sigua/mercado/inscriptions.ts'), 'utf8')
    assert.match(handler, /\.eq\('status', 'active'\)\s*\.eq\('is_unclaimed', true\)/)
    assert.match(handler, /status\(409\)/)
    assert.equal(handler.match(/from\(VENDORS_TABLE\)/g)?.length, 1)
    assert.match(handler, /from\(VENDORS_TABLE\)\s*\.select\('id, name, slug'\)/)
    assert.equal(/contact_email/.test(handler), false)
  })

  it('la bandeja admin lista WhatsApp, plan y autorización', () => {
    const applications = readFileSync(
      join(process.cwd(), 'pages/api/sigua/admin/mercado/applications.ts'),
      'utf8'
    )
    assert.match(applications, /whatsapp/)
    assert.match(applications, /presence_plan/)
    assert.match(applications, /authorized_at/)
    assert.match(applications, /Para aprobar usa «Crear ficha»/)

    const inbox = readFileSync(join(process.cwd(), 'pages/sigua/app/mercado/solicitudes.tsx'), 'utf8')
    assert.match(inbox, /WhatsApp/)
    assert.match(inbox, /presence_plan/)

    const nueva = readFileSync(join(process.cwd(), 'pages/sigua/app/mercado/fichas/nueva.tsx'), 'utf8')
    assert.match(nueva, /applicationToVendorDraft\(application\)/)
    assert.match(nueva, /presence_plan === 'featured_vip'/)
  })

  it('el formulario público usa el mismo Zod, honeypot y radio de plan', () => {
    const form = readFileSync(join(process.cwd(), 'components/mercado/InscriptionForm.tsx'), 'utf8')
    assert.match(form, /parseMercadoInscription/)
    assert.match(form, /name="presencePlan"/)
    assert.match(form, /type="radio"/)
    assert.match(form, /tabIndex=\{-1\}/)
    assert.match(form, /aria-hidden="true"/)
    assert.match(form, /name="website"/)
    assert.match(form, /claim \? MERCADO_CLAIM_AUTHORIZATION_TEXT : MERCADO_INSCRIPTION_AUTHORIZATION_TEXT/)
    // Off until React is ready: a native submit would put the owner's phone in the URL.
    assert.match(form, /disabled=\{!ready \|\| sending \|\| preparingPhotos\}/)
    assert.match(form, /required/)
    assert.match(form, /<InscriptionPhotos/)
  })

  it('avisa al buzón de operación por default', () => {
    assert.equal(MERCADO_INSCRIPTION_NOTIFY_DEFAULT, 'jorge7gomez@gmail.com')
    const previous = process.env.MERCADO_INSCRIPTION_NOTIFY_EMAIL
    const previousNotify = process.env.NOTIFY_EMAIL
    try {
      delete process.env.MERCADO_INSCRIPTION_NOTIFY_EMAIL
      delete process.env.NOTIFY_EMAIL
      assert.equal(mercadoInscriptionNotifyEmail(), 'jorge7gomez@gmail.com')
    } finally {
      if (previous === undefined) delete process.env.MERCADO_INSCRIPTION_NOTIFY_EMAIL
      else process.env.MERCADO_INSCRIPTION_NOTIFY_EMAIL = previous
      if (previousNotify === undefined) delete process.env.NOTIFY_EMAIL
      else process.env.NOTIFY_EMAIL = previousNotify
    }
  })
})
