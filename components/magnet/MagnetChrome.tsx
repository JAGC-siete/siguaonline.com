import { useEffect, type ReactNode } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { bodyFont, displayFont } from './home/fonts'
import { focusRing, primaryButton } from './home/ui'
import { trackCTAClick } from '../../lib/analytics/googleAds'
import { APP_LOGIN_PATH } from '../../lib/ops/paths'
import { serializeJsonLd } from '../../lib/seo/schema'
import { siteAbsoluteUrl } from '../../lib/site'
import { HOME_OG_IMAGE } from '../../lib/magnet/home-seo'
import { cn } from '../../lib/utils'

export default function MagnetChrome({
  title,
  description,
  keywords,
  canonicalPath,
  jsonLd,
  ctaLabel,
  children,
}: {
  title: string
  description: string
  keywords?: string
  canonicalPath: string
  jsonLd: unknown
  ctaLabel: string
  children: ReactNode
}) {
  const canonical = siteAbsoluteUrl(canonicalPath)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    // Only sections still below the fold, so nothing already on screen blinks.
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section')).filter(
      (section) => section.getBoundingClientRect().top > window.innerHeight
    )
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px' }
    )
    for (const section of sections) {
      section.classList.add('wyc-reveal')
      observer.observe(section)
    }
    return () => observer.disconnect()
  }, [])

  function scrollToForm() {
    trackCTAClick(ctaLabel, 'header')
    document.getElementById('solicitud')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className={cn(displayFont.variable, bodyFont.variable, 'flex min-h-screen flex-col bg-wyc-night font-body text-white')}>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        {keywords ? <meta name="keywords" content={keywords} /> : null}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:locale" content="es_HN" />
        <meta property="og:site_name" content="Webycitas" />
        <meta property="og:image" content={siteAbsoluteUrl(HOME_OG_IMAGE.path)} />
        <meta property="og:image:width" content={String(HOME_OG_IMAGE.width)} />
        <meta property="og:image:height" content={String(HOME_OG_IMAGE.height)} />
        <meta property="og:image:alt" content="Webycitas: más clientes con tu negocio en la web" />
        <meta name="twitter:card" content="summary_large_image" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      </Head>
      <header className="sticky top-0 z-40 border-b border-wyc-line bg-wyc-night/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className={cn('flex items-center gap-2 rounded-lg', focusRing)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-wyc-green">
              <MapPin className="h-[18px] w-[18px] text-wyc-night" strokeWidth={2.25} aria-hidden />
            </span>
            {/* Below 360px only the pin fits next to the CTA; the name stays for screen readers */}
            <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-white max-[359px]:sr-only">
              Webycitas
            </span>
          </Link>
          <div className="flex items-center gap-5">
            <Link
              href={APP_LOGIN_PATH}
              onClick={() => trackCTAClick('iniciar_sesion', 'header')}
              className={cn('hidden rounded text-sm font-semibold text-white/75 hover:text-white sm:inline', focusRing)}
            >
              Iniciar sesión
            </Link>
            <button type="button" className={cn(primaryButton, 'whitespace-nowrap px-4 text-[15px]')} onClick={scrollToForm}>
              {ctaLabel}
            </button>
          </div>
        </div>
      </header>
      <main className="flex flex-col">{children}</main>
    </div>
  )
}
