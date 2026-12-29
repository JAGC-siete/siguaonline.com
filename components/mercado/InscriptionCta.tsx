import type { ReactNode } from 'react'
import Link from 'next/link'
import { mercadoInscriptionPath } from '../../lib/mercado/paths'
import styles from './mercado.module.css'

const CTA_TITLE = 'Pon tu negocio en la vitrina'
export const MERCADO_REGISTER_TITLE = '¿Tu negocio no está en el directorio?'
export const MERCADO_REGISTER_BODY =
  'Crea gratis la página de tu negocio con fotos, WhatsApp, dirección y horario. No necesitas crear una cuenta.'
export const MERCADO_REGISTER_LABEL = 'Registra tu negocio gratis'

export function MercadoInscriptionHeaderLink() {
  return (
    <Link href={mercadoInscriptionPath()} className={`${styles.ctaSolid} ${styles.headerCta}`}>
      {MERCADO_REGISTER_LABEL}
    </Link>
  )
}

export function MercadoInscriptionBanner({ children }: { children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-12">
      <div className={styles.panelLocal}>
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className={styles.sectionTitle}>{CTA_TITLE}</h2>
            <p className="mt-3" style={{ color: 'var(--mercado-muted)' }}>
              {MERCADO_REGISTER_BODY}
            </p>
          </div>
          <Link href={mercadoInscriptionPath()} className={styles.ctaSolid}>
            {MERCADO_REGISTER_LABEL}
          </Link>
        </div>
        {children}
      </div>
    </section>
  )
}
