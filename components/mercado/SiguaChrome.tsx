/**
 * Sigua Online page frame: brand fonts, header with the awning logo, phone menu, footer and the
 * phone-only sticky button. The home and the business pages share it so the brand lives in one place.
 */

import Head from 'next/head'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { MERCADO_REGISTER_LABEL } from './InscriptionCta'
import { LogoMark } from './SiguaArt'
import styles from './sigua-home.module.css'
import { MERCADO_HOME_COPY, MERCADO_SEO, SIGUA_SOCIAL_LINKS } from '../../lib/mercado/home'
import { mercadoHomePath, mercadoInscriptionPath, mercadoV2HomePath } from '../../lib/mercado/paths'
import { PRIVACY_PUBLIC_PATH, TERMS_PUBLIC_PATH } from '../../lib/marketing/legal-paths'

const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600&family=Nunito:wght@700;800;900&display=swap'
const LOAD_FONTS = `(function(){var l=document.createElement('link');l.rel='stylesheet';l.href='${FONTS_HREF}';document.head.appendChild(l)})()`

const NAV = [
  { href: '/#negocios', label: 'Negocios' },
  { href: '/#categorias', label: 'Categorías' },
  { href: mercadoV2HomePath(), label: 'Mercado San Pablo' },
  { href: '/#como-funciona', label: '¿Cómo funciona?' },
]

function Logo() {
  return (
    <Link href={mercadoHomePath()} className={styles.logo}>
      <LogoMark width={64} />
      <span className={styles.logoWords}>
        <span className={styles.logoSigua}>Sigua</span> <span className={styles.logoOnline}>Online</span>
      </span>
    </Link>
  )
}

export default function SiguaChrome({
  children,
  sticky,
  stickyHidden = false,
}: {
  children: ReactNode
  /** Shown fixed at the bottom on phones. Defaults to the register button. */
  sticky?: ReactNode
  /** The page hides the bar while the same action is already on screen. */
  stickyHidden?: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const hidden = stickyHidden || menuOpen

  return (
    <>
      <Head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Added by script so the fonts never hold back the first paint; font-display: swap does the rest. */}
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>
          <link rel="stylesheet" href={FONTS_HREF} />
        </noscript>
      </Head>

      <div className={styles.page}>
        <a href="#contenido" className={styles.skip}>
          Saltar al contenido
        </a>
        <header className={styles.header}>
          <Logo />
          <nav aria-label="Principal" className={styles.navDesktop}>
            {NAV.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href={mercadoInscriptionPath()} className={`${styles.btnBrand} ${styles.headerCta}`}>
            {MERCADO_REGISTER_LABEL}
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg aria-hidden="true" width="24" height="20" viewBox="0 0 24 20">
              <path
                d={menuOpen ? 'M4 2L20 18M20 2L4 18' : 'M3 3H21M3 10H21M3 17H21'}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            {menuOpen ? 'Cerrar' : 'Menú'}
          </button>
          {menuOpen && (
            <nav id="menu-movil" aria-label="Principal" className={styles.menuPanel}>
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
        </header>

        <main id="contenido">{children}</main>

        <footer className={styles.footer}>
          <div className={`${styles.inner} ${styles.footerGrid}`}>
            <Logo />
            <p>{MERCADO_HOME_COPY.footerNote}</p>
            <nav aria-label="Pie de página" className={styles.footerLinks}>
              <Link href={PRIVACY_PUBLIC_PATH}>Privacidad</Link>
              <Link href={TERMS_PUBLIC_PATH}>Términos</Link>
              {SIGUA_SOCIAL_LINKS.map((link) => (
                <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              ))}
            </nav>
            <p className={styles.footerPlace}>
              {MERCADO_SEO.city}, {MERCADO_SEO.region}, Honduras
            </p>
          </div>
        </footer>

        {/* Slides away instead of vanishing; inert keeps it out of the tab order while hidden. */}
        <div
          className={`${styles.stickyCta} ${hidden ? styles.stickyCtaHidden : ''}`}
          aria-hidden={hidden}
          inert={hidden}
        >
          {sticky ?? (
            <Link href={mercadoInscriptionPath()} className={styles.btnBrand}>
              {MERCADO_REGISTER_LABEL}
            </Link>
          )}
        </div>
      </div>
    </>
  )
}
