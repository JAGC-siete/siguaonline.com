import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { faqAnswerParagraphs, faqClosingCta } from '../lib/landings/faq'
import { landingFaqJsonLd } from '../lib/landings/jsonld'
import { faqBlockSchema, MAX_FAQ_ITEMS } from '../lib/landings/page-schema'
import { editorFormSchema } from '../lib/landings/editor-form'
import { templateContentFor } from '../lib/landings/templates'
import { serializeJsonLd } from '../lib/seo/schema'

const item = { question: '¿Qué es un decant?', answer: 'Una porción del perfume original.' }

describe('bloque de preguntas frecuentes', () => {
  it('sigue aceptando el bloque viejo sin campos nuevos', () => {
    const parsed = faqBlockSchema.parse({ id: 'preguntas', kind: 'faq', title: 'Preguntas', items: [item] })
    assert.equal(parsed.eyebrow, undefined)
    assert.equal(parsed.closingCtaLabel, undefined)
  })

  it('acepta etiqueta, subtítulo y cierre a WhatsApp', () => {
    const parsed = faqBlockSchema.parse({
      id: 'preguntas',
      kind: 'faq',
      eyebrow: 'Ayuda',
      title: 'Preguntas frecuentes',
      subtitle: 'Lo que más nos preguntan.',
      items: [item],
      closingText: '¿No encontraste tu respuesta?',
      closingCtaLabel: 'Escríbenos',
      closingMessage: 'Hola, tengo una pregunta.',
    })
    assert.equal(parsed.eyebrow, 'Ayuda')
    assert.equal(parsed.closingCtaLabel, 'Escríbenos')
  })

  it(`permite hasta ${MAX_FAQ_ITEMS} preguntas y respuestas de 900 caracteres`, () => {
    const base = { id: 'preguntas', kind: 'faq', title: 'Preguntas' }
    const items = Array.from({ length: MAX_FAQ_ITEMS }, () => ({ ...item, answer: 'a'.repeat(900) }))
    assert.equal(faqBlockSchema.safeParse({ ...base, items }).success, true)
    assert.equal(faqBlockSchema.safeParse({ ...base, items: [...items, item] }).success, false)
    assert.equal(
      faqBlockSchema.safeParse({ ...base, items: [{ ...item, answer: 'a'.repeat(901) }] }).success,
      false
    )
  })

  it('el editor convierte campos vacíos del cierre en "sin cierre"', () => {
    const content = templateContentFor('perfumeria')
    const blocks = content.blocks.map((block) =>
      block.kind === 'faq' ? { ...block, eyebrow: '', closingText: '', closingCtaLabel: '', closingMessage: '' } : block
    )
    const parsed = editorFormSchema.parse({ ...content, blocks, _title: 'Perfumería', _slug: 'perfumeria-demo' })
    const faq = parsed.blocks.find((block) => block.kind === 'faq')
    assert.ok(faq && faq.kind === 'faq')
    assert.equal(faq.closingCtaLabel, undefined)
    assert.equal(faqClosingCta(faq), null)
  })
})

describe('respuestas y cierre', () => {
  it('cada línea con texto es un párrafo', () => {
    assert.deepEqual(faqAnswerParagraphs('Primero.\r\n\n  Segundo.  \nTercero.'), ['Primero.', 'Segundo.', 'Tercero.'])
  })

  it('el cierre abre WhatsApp solo si hay texto de botón', () => {
    assert.equal(faqClosingCta({ closingCtaLabel: '  ' }), null)
    assert.deepEqual(faqClosingCta({ closingCtaLabel: 'Escríbenos', closingMessage: 'Hola' }), {
      label: 'Escríbenos',
      action: 'whatsapp',
      message: 'Hola',
    })
  })
})

describe('JSON-LD FAQPage', () => {
  const page = (overrides: { noindex?: boolean; visible?: boolean; answer?: string } = {}) =>
    ({
      slug: 'x',
      templateType: 'perfumeria',
      content: {
        meta: { noindex: overrides.noindex ?? false, seoDescription: 'd' },
        business: { name: 'Perfumería', socials: {} },
        blocks: [
          {
            id: 'preguntas',
            kind: 'faq',
            visible: overrides.visible ?? true,
            title: 'Preguntas',
            items: [{ question: '¿Hacen envíos?', answer: overrides.answer ?? 'Sí.\nA todo el país.' }],
          },
        ],
      },
    }) as never

  it('lista las preguntas visibles con sus párrafos', () => {
    const jsonLd = landingFaqJsonLd(page())
    assert.ok(jsonLd)
    assert.equal(jsonLd['@type'], 'FAQPage')
    assert.deepEqual(jsonLd.mainEntity, [
      {
        '@type': 'Question',
        name: '¿Hacen envíos?',
        acceptedAnswer: { '@type': 'Answer', text: 'Sí.\n\nA todo el país.' },
      },
    ])
  })

  it('se omite en noindex o si el bloque está oculto', () => {
    assert.equal(landingFaqJsonLd(page({ noindex: true })), null)
    assert.equal(landingFaqJsonLd(page({ visible: false })), null)
  })

  it('una respuesta con </script> sale escapada', () => {
    const jsonLd = landingFaqJsonLd(page({ answer: '</script><script>alert(1)</script>' }))
    assert.ok(jsonLd)
    assert.ok(!serializeJsonLd(jsonLd).includes('</script>'))
  })
})
