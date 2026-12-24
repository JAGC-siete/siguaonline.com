/**
 * Helpers del bloque de preguntas frecuentes, compartidos por todas las plantillas.
 */

import type { LandingBlock, LandingCta } from '../../types/landing'

type FaqBlock = Extract<LandingBlock, { kind: 'faq' }>

/** El owner escribe la respuesta en un textarea: cada línea con texto es un párrafo. */
export function faqAnswerParagraphs(answer: string): string[] {
  return answer
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** El cierre siempre lleva a WhatsApp: es donde estos negocios contestan dudas. */
export function faqClosingCta(block: Pick<FaqBlock, 'closingCtaLabel' | 'closingMessage'>): LandingCta | null {
  const label = block.closingCtaLabel?.trim()
  if (!label) return null
  return { label, action: 'whatsapp', message: block.closingMessage?.trim() || undefined }
}
