import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useMemo, type ReactNode } from 'react'
import { MercadoInscriptionHeaderLink } from './InscriptionCta'
import MercadoFooter from './MercadoFooter'
import MercadoHowItWorks from './MercadoHowItWorks'
import { useMercadoSitePublic } from './useMercadoSitePublic'
import {
  mercadoHomePath,
  mercadoInscriptionPath,
  mercadoV2HomePath,
  stripSiguaPrefix,
} from '../../lib/mercado/paths'
import { MERCADO_SEO } from '../../lib/mercado/home'
import styles from './mercado.module.css'

function homeAnchor(hash: string) {
  return `${mercadoHomePath()}#${hash}`
}

export default function MercadoPublicShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const showInscriptionLink = stripSiguaPrefix(router.pathname) !== mercadoInscriptionPath()
  const site = useMercadoSitePublic()

  const nav = useMemo(
    () => [
      { href: homeAnchor('negocios'), label: 'Negocios' },
      { href: homeAnchor('categorias'), label: 'Categorías' },
      { href: mercadoV2HomePath(), label: 'Mercado San Pablo' },
    ],
    []
  )

  return (
    <div className={`${styles.shell} ${styles.directoryShell}`}>
      <Head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </Head>
      <div className={styles.stickyChrome}>
        <header className={styles.header}>
          <div className={styles.headerRow}>
            <Link href={mercadoHomePath()} className={styles.brand}>
              {MERCADO_SEO.name}
            </Link>

            <nav className={styles.headerNav} aria-label="Secciones del directorio">
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className={styles.headerNavLink}>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className={styles.headerActions}>
              <MercadoHowItWorks />
              {showInscriptionLink ? <MercadoInscriptionHeaderLink /> : null}
            </div>
          </div>
        </header>
      </div>

      <main>{children}</main>
      <MercadoFooter
        hoursRows={site.hoursRows}
        supportWhatsapp={site.supportWhatsapp}
      />
    </div>
  )
}
