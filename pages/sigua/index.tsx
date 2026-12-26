/**
 * Home de Sigua Online: directorio público de negocios en /.
 * Solo fichas reales de la base; sin filas pinta el estado vacío con CTA de inscripción.
 */

import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { GetStaticProps } from 'next'
import { useRouter } from 'next/router'
import { Search } from 'lucide-react'
import MercadoPublicShell from '../../components/mercado/MercadoPublicShell'
import { MERCADO_REGISTER_LABEL, MercadoInscriptionBanner } from '../../components/mercado/InscriptionCta'
import SanPabloMarketStatus from '../../components/mercado/SanPabloMarketStatus'
import VendorCard from '../../components/mercado/VendorCard'
import styles from '../../components/mercado/mercado.module.css'
import {
  VENDOR_CATEGORY_LABEL,
  hasCategoryPage,
  isVendorCategory,
} from '../../lib/mercado/categories'
import { categoriesWithListings, categoryFromQuery } from '../../lib/mercado/category-meta'
import { VENDOR_CATEGORY_ICON } from '../../lib/mercado/category-icons'
import { MERCADO_HERO_PHOTO, MERCADO_HOME_COPY, MERCADO_SEO } from '../../lib/mercado/home'
import { mercadoDirectoryJsonLd, serializeJsonLd } from '../../lib/mercado/jsonld'
import {
  mercadoAssetUrl,
  mercadoHomeCanonical,
  mercadoHomeDescription,
  mercadoHomeTitle,
} from '../../lib/mercado/meta'
import { MERCADO_HOW_IT_WORKS_STEPS, MERCADO_LISTING_STEPS } from '../../lib/mercado/how-it-works'
import {
  mercadoCategoryPath,
  mercadoHomePath,
  mercadoInscriptionPath,
  mercadoV2HomePath,
} from '../../lib/mercado/paths'
import { mercadoStaticSrc } from '../../lib/mercado/assets'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import { isSanPabloMarketSearch, searchVendors } from '../../lib/mercado/search'
import {
  MERCADO_ISR_REVALIDATE_SECONDS,
  resolvePublicVendors,
} from '../../lib/mercado/vendors-db'

const PHONE = '(max-width: 430px)'

interface MercadoHomeProps {
  vendors: PublicVendorCard[]
}

export default function MercadoHomePage({ vendors }: MercadoHomeProps) {
  const router = useRouter()
  const rawCategory = typeof router.query.categoria === 'string' ? router.query.categoria : ''
  // Only "otros" has no page of its own, so it is the one category still filtered here.
  const category = isVendorCategory(rawCategory) && !hasCategoryPage(rawCategory) ? rawCategory : null
  const stripCategories = useMemo(() => categoriesWithListings(vendors), [vendors])
  const [search, setSearch] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)

  // Old filter links. The page is static, so only the browser sees the query.
  useEffect(() => {
    const target = categoryFromQuery(router.query.categoria)
    if (target) void router.replace(mercadoCategoryPath(target))
  }, [router, router.query.categoria])

  useEffect(() => {
    if (typeof router.query.q === 'string') setSearch(router.query.q)
  }, [router.query.q])

  const byCategory = useMemo(() => {
    if (!category) return vendors
    return vendors.filter((vendor) => vendor.category === category)
  }, [vendors, category])

  const visible = useMemo(() => searchVendors(byCategory, search), [byCategory, search])

  const onSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextQuery: Record<string, string> = {}
    if (category) nextQuery.categoria = category
    if (search.trim()) nextQuery.q = search.trim()
    void router.push({ pathname: mercadoHomePath(), query: nextQuery }, undefined, {
      shallow: true,
      scroll: false,
    })
    // The cover fills most of a phone: close the keyboard and take people to the results.
    searchInput.current?.blur()
    document.getElementById('negocios')?.scrollIntoView()
  }

  const showAll = () => {
    setSearch('')
    void router.push(mercadoHomePath(), undefined, { shallow: true, scroll: false })
  }

  const searching = search.trim() !== ''
  const sanPabloSearch = isSanPabloMarketSearch(search)
  const title = mercadoHomeTitle()
  const description = mercadoHomeDescription()
  const canonical = mercadoHomeCanonical()
  const ogImage = mercadoAssetUrl(MERCADO_SEO.heroImage)
  const jsonLd = mercadoDirectoryJsonLd(vendors)

  // While searching, the results take the place right under the search box.
  const categoriesSection = (
    <section id="categorias" className={`${styles.homeSection} mx-auto max-w-6xl px-4 pt-12`}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className={styles.sectionTitle}>{MERCADO_HOME_COPY.categoriesTitle}</h2>
        {category && (
          <Link
            href={mercadoHomePath()}
            className="text-sm font-semibold underline"
            style={{ color: 'var(--mercado-chile)' }}
          >
            Ver todas
          </Link>
        )}
      </div>
      {stripCategories.length === 0 ? (
        <p style={{ color: 'var(--mercado-muted)' }}>
          Las categorías aparecen aquí cuando se publican los primeros negocios.
        </p>
      ) : (
        <div className={styles.categoryStrip}>
          {stripCategories.map((key) => {
            const active = category === key
            const Icon = VENDOR_CATEGORY_ICON[key]
            return (
              <Link
                key={key}
                href={
                  hasCategoryPage(key)
                    ? mercadoCategoryPath(key)
                    : { pathname: mercadoHomePath(), query: { categoria: key } }
                }
                className={`${styles.categoryCard} ${active ? styles.categoryCardActive : ''}`}
              >
                <span className={styles.categoryIcon} aria-hidden>
                  <Icon className="h-9 w-9" strokeWidth={1.75} />
                </span>
                <p>{VENDOR_CATEGORY_LABEL[key]}</p>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )

  // It closes the page, or answers a search for the market.
  const sanPabloPanel = (
    <div className={`${styles.panelLocal} flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between`}>
      <div className="max-w-2xl">
        <h2 className={styles.sectionTitle}>{MERCADO_HOME_COPY.sanPabloTitle}</h2>
        <SanPabloMarketStatus />
        <p className="mt-3" style={{ color: 'var(--mercado-muted)' }}>
          {MERCADO_HOME_COPY.sanPabloBody}
        </p>
      </div>
      <Link href={mercadoV2HomePath()} className={styles.ctaSolid}>
        {MERCADO_HOME_COPY.sanPabloCta}
      </Link>
    </div>
  )

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="es_HN" />
        <meta property="og:site_name" content={MERCADO_SEO.name} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        {ogImage && <meta property="og:image" content={ogImage} />}
        {ogImage && <meta property="og:image:alt" content={MERCADO_SEO.name} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        {ogImage && <meta name="twitter:image" content={ogImage} />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      </Head>
      <MercadoPublicShell>
        <div className={styles.home}>
          <section className={styles.homeHero}>
            <picture>
              <source media={PHONE} type="image/avif" srcSet={mercadoStaticSrc(MERCADO_HERO_PHOTO.phoneAvif)} />
              <source media={PHONE} type="image/webp" srcSet={mercadoStaticSrc(MERCADO_HERO_PHOTO.phoneWebp)} />
              <source type="image/avif" srcSet={mercadoStaticSrc(MERCADO_HERO_PHOTO.avif)} />
              <img
                className={styles.heroPhoto}
                src={mercadoStaticSrc(MERCADO_HERO_PHOTO.webp)}
                alt=""
                width={1280}
                height={720}
                fetchPriority="high"
              />
            </picture>
            <div className={styles.homeHeroInner}>
              <h1 className={styles.homeHeroName}>{MERCADO_HOME_COPY.h1}</h1>
              <p className={`${styles.homeHeroTitle} text-balance`}>{MERCADO_HOME_COPY.headline}</p>
              <p className={styles.homeHeroLead}>{MERCADO_HOME_COPY.lead}</p>
              <form
                onSubmit={onSearchSubmit}
                className={styles.searchForm}
                role="search"
              >
                <div className={styles.searchBar}>
                  <Search className="ml-4 h-6 w-6 shrink-0 text-stone-400" aria-hidden />
                  <label htmlFor="mercado-search" className="sr-only">
                    ¿Qué buscas hoy?
                  </label>
                  <input
                    id="mercado-search"
                    ref={searchInput}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Hotel, ferretería…"
                    className="h-14 min-w-0 flex-1 text-ellipsis border-0 bg-transparent px-4 text-lg text-stone-800 shadow-none ring-0 placeholder:text-stone-400 focus:border-0 focus:outline-none focus:ring-0"
                    autoComplete="off"
                  />
                  <button type="submit" className={styles.searchSubmit}>
                    Buscar
                  </button>
                </div>
              </form>
            </div>
          </section>

          {!searching && categoriesSection}

          <section id="negocios" className={`${styles.homeSection} mx-auto max-w-6xl px-4 py-12`}>
            <h2 className={`${styles.sectionTitle} mb-6`}>
              {category
                ? VENDOR_CATEGORY_LABEL[category]
                : searching
                  ? 'Resultados de tu búsqueda'
                  : MERCADO_HOME_COPY.directoryTitle}
            </h2>
            {sanPabloSearch && <div className="mb-6">{sanPabloPanel}</div>}
            {vendors.length === 0 ? (
              <div
                className="rounded-xl border px-4 py-10 text-center"
                style={{ borderColor: 'var(--mercado-line)', color: 'var(--mercado-muted)' }}
              >
                <p>{MERCADO_HOME_COPY.emptyDirectory}</p>
                <Link href={mercadoInscriptionPath()} className={`${styles.ctaSolid} mt-4`}>
                  {MERCADO_REGISTER_LABEL}
                </Link>
              </div>
            ) : visible.length === 0 ? (
              !sanPabloSearch && (
                <p
                  className="rounded-xl border px-4 py-10 text-center"
                  style={{ borderColor: 'var(--mercado-line)', color: 'var(--mercado-muted)' }}
                >
                  No encontramos negocios con esa búsqueda. Prueba con otra palabra o{' '}
                  <button type="button" className="font-semibold underline" onClick={showAll}>
                    mira todos
                  </button>
                  .
                </p>
              )
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((vendor) => (
                  <VendorCard key={vendor.slug} vendor={vendor} />
                ))}
              </div>
            )}
          </section>

          {searching && <div className="pb-12">{categoriesSection}</div>}

          <section id="por-que" className={`${styles.homeSection} mx-auto max-w-6xl px-4 pb-12`}>
            <p className={styles.homeKicker}>{MERCADO_HOME_COPY.reasonsKicker}</p>
            <h2 className={`${styles.sectionTitle} mt-2`}>{MERCADO_HOME_COPY.reasonsTitle}</h2>
            <p className={styles.homeLead}>{MERCADO_HOME_COPY.reasonsLead}</p>
            <div className={styles.homeReasons}>
              {MERCADO_HOME_COPY.reasons.map((reason) => (
                <article key={reason.title} className={styles.homeReason}>
                  <h3>{reason.title}</h3>
                  <p>{reason.body}</p>
                </article>
              ))}
            </div>
          </section>

          <section id="como-comprar" className={`${styles.homeSection} mx-auto max-w-6xl px-4 pb-12`}>
            <div className={styles.panelLocal}>
              <h2 className={styles.sectionTitle}>{MERCADO_HOME_COPY.howItWorksTitle}</h2>
              <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-3" style={{ color: 'var(--mercado-muted)' }}>
                {MERCADO_HOW_IT_WORKS_STEPS.map((step) => (
                  <li key={step.n}>
                    <strong style={{ color: 'var(--mercado-cacao)' }}>
                      {step.n}. {step.title}
                    </strong>
                    <p className="mt-1">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <MercadoInscriptionBanner>
            <div
              id="como-funciona-negocios"
              className={`${styles.homeSection} mt-8 border-t pt-6`}
              style={{ borderColor: 'var(--mercado-line)' }}
            >
              <h3 className={styles.groupTitle}>Cómo aparece tu negocio</h3>
              <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-3" style={{ color: 'var(--mercado-muted)' }}>
                {MERCADO_LISTING_STEPS.map((step) => (
                  <li key={step.n}>
                    <strong style={{ color: 'var(--mercado-cacao)' }}>
                      {step.n}. {step.title}
                    </strong>
                    <p className="mt-1">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </MercadoInscriptionBanner>

          {!sanPabloSearch && (
            <section id="mercado-san-pablo" className={`${styles.homeSection} mx-auto max-w-6xl px-4 pb-16`}>
              {sanPabloPanel}
            </section>
          )}
        </div>
      </MercadoPublicShell>
    </>
  )
}

export const getStaticProps: GetStaticProps<MercadoHomeProps> = async () => {
  const resolved = await resolvePublicVendors(null)

  return {
    props: {
      vendors: resolved.vendors,
    },
    revalidate: MERCADO_ISR_REVALIDATE_SECONDS,
  }
}
