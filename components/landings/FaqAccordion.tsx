/**
 * Preguntas frecuentes para todas las plantillas: acordeón de tarjetas y cierre a WhatsApp.
 * Cada renderer pone su <section> y su tipografía de títulos; los colores salen de
 * variables --faq-* con valores por defecto derivados de currentColor y --lp-accent.
 */

import { resolveCta } from '../../lib/landings/cta'
import { faqAnswerParagraphs, faqClosingCta } from '../../lib/landings/faq'
import { cn } from '../../lib/utils'
import type { LandingBlock, LandingPageBusiness } from '../../types/landing'
import styles from './faq-accordion.module.css'

interface FaqAccordionProps {
  block: Extract<LandingBlock, { kind: 'faq' }>
  business: LandingPageBusiness
  centered?: boolean
  titleClassName?: string
  leadClassName?: string
}

export default function FaqAccordion({
  block,
  business,
  centered = false,
  titleClassName,
  leadClassName,
}: FaqAccordionProps) {
  const closingCta = faqClosingCta(block)
  const closing = closingCta ? resolveCta(closingCta, business, null) : null

  return (
    <div className={cn(styles.root, centered && styles.centered)}>
      <header className={styles.header}>
        {block.eyebrow ? <span className={styles.eyebrow}>{block.eyebrow}</span> : null}
        <h2 className={titleClassName}>{block.title}</h2>
        {block.subtitle ? <p className={leadClassName}>{block.subtitle}</p> : null}
      </header>

      <div className={styles.list}>
        {block.items.map((item, index) => (
          // `name` compartido: el navegador cierra la pregunta abierta al abrir otra.
          <details key={`${block.id}-${index}`} name={`faq-${block.id}`} className={styles.item}>
            <summary className={styles.question}>
              <span>{item.question}</span>
              <span className={styles.icon} aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </summary>
            <div className={styles.answer}>
              {faqAnswerParagraphs(item.answer).map((paragraph, line) => (
                <p key={line}>{paragraph}</p>
              ))}
            </div>
          </details>
        ))}
      </div>

      {closing ? (
        <div className={styles.closing}>
          {block.closingText ? <p className={styles.closingText}>{block.closingText}</p> : null}
          <a href={closing.href} className={styles.closingCta} target="_blank" rel="noopener noreferrer">
            {closing.label}
          </a>
        </div>
      ) : null}
    </div>
  )
}
