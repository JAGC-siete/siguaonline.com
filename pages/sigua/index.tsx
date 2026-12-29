/**
 * Home de Sigua Online: el directorio de negocios de Siguatepeque, con la línea gráfica de los toldos.
 * Solo fichas reales de la base; sin filas pinta el estado vacío con CTA de inscripción.
 */

import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { GetStaticProps } from 'next'
import { useRouter } from 'next/router'
import { MERCADO_REGISTER_LABEL } from '../../components/mercado/InscriptionCta'
import SiguaChrome from '../../components/mercado/SiguaChrome'
import { Awning, CategoryArt, ClockIcon, PinIcon, SceneDrawing, type SceneArt } from '../../components/mercado/SiguaArt'
import { trackContact } from '../../components/mercado/VendorWhatsAppButton'
import styles from '../../components/mercado/sigua-home.module.css'
import {
  VENDOR_CATEGORIES_WITH_PAGE,
  VENDOR_CATEGORY_LABEL,
  type VendorCategoryWithPage,
} from '../../lib/mercado/categories'
import { categoryFromQuery } from '../../lib/mercado/category-meta'
import { MERCADO_GEO, MERCADO_HOME_COPY, MERCADO_SEO, SAN_PABLO_MARKET } from '../../lib/mercado/home'
import { MERCADO_PLAN_PAYMENT_NOTE, MERCADO_PRESENCE_PLAN_COPY } from '../../lib/mercado/inscription-schema'
import { mercadoDirectoryJsonLd, mercadoVendorJsonLd, serializeJsonLd } from '../../lib/mercado/jsonld'
import { vendorLocationLine } from '../../lib/mercado/location'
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
  mercadoVendorPath,
} from '../../lib/mercado/paths'
import { mercadoStaticSrc } from '../../lib/mercado/assets'
import { coverPhoto, MAX_PHOTOS } from '../../lib/mercado/photos'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import { isSanPabloMarketSearch, searchVendors } from '../../lib/mercado/search'
import {
  MERCADO_ISR_REVALIDATE_SECONDS,
  resolvePublicVendors,
} from '../../lib/mercado/vendors-db'
import {
  MERCADO_DIRECTORY_WHATSAPP,
  vendorPhoneHref,
  vendorReservationHref,
  vendorWhatsAppLabel,
} from '../../lib/mercado/whatsapp'

const OG_IMAGE = '/mercado/og-sigua-online.png'

const QUICK_CATEGORIES: VendorCategoryWithPage[] = ['comida', 'ferreteria', 'salud', 'belleza', 'hospedaje']

const REASON_ART: SceneArt[] = ['chat', 'canasta', 'carrito']

const BASIC_FEATURES = [
  'Página propia',
  `Hasta ${MAX_PHOTOS} fotos`,
  'Descripción, dirección y horario',
  'Botones para que te escriban y te llamen',
]

const supportHref = (text: string) =>
  `https://wa.me/${MERCADO_DIRECTORY_WHATSAPP}?text=${encodeURIComponent(text)}`

const HELP_HREF = supportHref('SIGUA')
const RECOMMEND_HREF = supportHref(`Hola, ${MERCADO_SEO.name}. Les recomiendo este negocio de Siguatepeque: `)

// jsonLd and plans come from getStaticProps: their modules (zod among them) stay off the phone.
type PlanCopy = { title: string; price: string }

interface MercadoHomeProps {
  vendors: PublicVendorCard[]
  jsonLd: string
  plans: { basic: PlanCopy; featured: PlanCopy; note: string }
}

function BusinessCard({ vendor }: { vendor: PublicVendorCard }) {
  const cover = coverPhoto(vendor)
  const location = vendorLocationLine(vendor)
  const whatsappHref = vendorReservationHref(vendor)

  return (
    <article className={styles.card}>
      {cover ? (
        <img
          src={mercadoStaticSrc(cover.src)}
          alt={cover.alt}
          width={640}
          height={400}
          loading="lazy"
          decoding="async"
          className={styles.cardPhoto}
        />
      ) : (
        <div className={styles.photoSlot}>Aquí va la foto de {vendor.name}</div>
      )}
      <div className={styles.cardBody}>
        <p className={styles.cardCategory}>{VENDOR_CATEGORY_LABEL[vendor.category]}</p>
        <h3 className={styles.cardName}>
          <Link href={mercadoVendorPath(vendor.slug)}>{vendor.name}</Link>
        </h3>
        {location && (
          <p className={styles.cardMeta}>
            <PinIcon className={styles.metaIcon} />
            {location}
          </p>
        )}
        {vendor.hoursNote && (
          <p className={styles.cardMeta}>
            <ClockIcon className={styles.metaIcon} />
            {vendor.hoursNote}
          </p>
        )}
        <div className={styles.cardActions}>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnWhatsapp}
              onClick={() => trackContact(vendor.id, 'whatsapp')}
            >
              {vendorWhatsAppLabel(vendor.category)}
            </a>
          )}
          {vendor.phone && (
            <a
              href={vendorPhoneHref(vendor.phone)}
              className={styles.btnCall}
              onClick={() => trackContact(vendor.id, 'phone')}
            >
              Llamar al <span className={styles.phone}>{vendor.phone}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export default function MercadoHomePage({ vendors, jsonLd, plans }: MercadoHomeProps) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [ownersCtaVisible, setOwnersCtaVisible] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const ownersCta = useRef<HTMLAnchorElement>(null)

  // Old filter links (?categoria=). The page is static, so only the browser sees the query.
  useEffect(() => {
    const target = categoryFromQuery(router.query.categoria)
    if (target) void router.replace(mercadoCategoryPath(target))
  }, [router, router.query.categoria])

  useEffect(() => {
    if (typeof router.query.q === 'string') setSearch(router.query.q)
  }, [router.query.q])

  // The bottom button would repeat the owners' one right under it.
  useEffect(() => {
    const target = ownersCta.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setOwnersCtaVisible(Boolean(entry?.isIntersecting)))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const visible = useMemo(() => searchVendors(vendors, search), [vendors, search])

  const onSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = search.trim()
    // On a phone the keyboard covers the results: close it and take people there.
    searchInput.current?.blur()
    void router
      .push({ pathname: mercadoHomePath(), query: q ? { q } : {} }, undefined, { shallow: true, scroll: false })
      // After the route change, which would otherwise move the page again.
      .then(() => document.getElementById('negocios')?.scrollIntoView())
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
  const ogImage = mercadoAssetUrl(OG_IMAGE)

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="index, follow" />
        <meta name="theme-color" content="#FFFAF3" />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="es_HN" />
        <meta property="og:site_name" content={MERCADO_SEO.name} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        {ogImage && <meta property="og:image" content={ogImage} />}
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Sigua Online: Mira qué ofrece Siguatepeque" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        {ogImage && <meta name="twitter:image" content={ogImage} />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </Head>

      <SiguaChrome stickyHidden={ownersCtaVisible}>
          <section className={styles.hero}>
            <Awning left="orange" right="green" className={styles.heroAwning} />
            <div className={styles.heroText}>
              <h1 className={styles.h1}>{MERCADO_HOME_COPY.h1}</h1>
              <p className={styles.lead}>{MERCADO_HOME_COPY.lead}</p>
              <form role="search" onSubmit={onSearchSubmit} className={styles.search}>
                <label htmlFor="mercado-search" className={styles.srOnly}>
                  ¿Qué buscas hoy?
                </label>
                <input
                  id="mercado-search"
                  ref={searchInput}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="¿Qué buscas hoy?"
                  autoComplete="off"
                  enterKeyHint="search"
                />
                <button type="submit">Buscar</button>
              </form>
            </div>
            <nav aria-label="Categorías rápidas" className={styles.counter}>
              <ul className={styles.counterGoods}>
                {QUICK_CATEGORIES.map((key) => (
                  <li key={key}>
                    <Link href={mercadoCategoryPath(key)}>
                      <CategoryArt category={key} size={128} />
                      <span>{VENDOR_CATEGORY_LABEL[key]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={mercadoInscriptionPath()} className={styles.counterLink}>
                ¿Tienes un negocio? Regístralo gratis
              </Link>
            </nav>
          </section>

          <section id="negocios" className={styles.section} aria-labelledby="negocios-titulo">
            <div className={styles.inner}>
              <h2 id="negocios-titulo" className={styles.h2}>
                {searching ? 'Resultados de tu búsqueda' : MERCADO_HOME_COPY.directoryTitle}
              </h2>
              {sanPabloSearch && (
                <p className={styles.notice}>
                  ¿Buscas el Mercado San Pablo?{' '}
                  <Link href={mercadoV2HomePath()}>Mira sus horarios y cómo llegar</Link>.
                </p>
              )}
              {vendors.length === 0 ? (
                <p className={styles.notice}>{MERCADO_HOME_COPY.emptyDirectory}</p>
              ) : (
                searching &&
                visible.length === 0 &&
                !sanPabloSearch && (
                  <p className={styles.notice}>
                    No encontramos negocios con esa búsqueda. Prueba con otra palabra o{' '}
                    <button type="button" onClick={showAll}>
                      mira todos
                    </button>
                    .
                  </p>
                )
              )}
              <div className={styles.cards}>
                {visible.map((vendor) => (
                  <BusinessCard key={vendor.slug} vendor={vendor} />
                ))}
                <Link href={mercadoInscriptionPath()} className={styles.cardInvite}>
                  <span className={styles.inviteTitle}>Tu negocio puede estar aquí</span>
                  <span className={styles.inviteAction}>{MERCADO_REGISTER_LABEL}</span>
                </Link>
              </div>
            </div>
          </section>

          <section id="categorias" className={styles.section} aria-labelledby="categorias-titulo">
            <div className={styles.inner}>
              <h2 id="categorias-titulo" className={styles.h2}>
                {MERCADO_HOME_COPY.categoriesTitle}
              </h2>
              <ul className={styles.categories}>
                {VENDOR_CATEGORIES_WITH_PAGE.map((key) => (
                  <li key={key}>
                    <Link href={mercadoCategoryPath(key)}>
                      <CategoryArt category={key} size={64} />
                      <span>{VENDOR_CATEGORY_LABEL[key]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="para-duenos" className={`${styles.band} ${styles.withAwning} ${styles.orange}`} aria-labelledby="duenos-titulo">
            <Awning left="yellow" right="green" className={styles.bandAwning} />
            <div className={`${styles.inner} ${styles.ownersGrid}`}>
              <div className={styles.ownersText}>
                <h2 id="duenos-titulo" className={styles.h2}>
                  {MERCADO_HOME_COPY.ownersTitle}
                </h2>
                <p className={styles.bodyLarge}>{MERCADO_HOME_COPY.ownersBody}</p>
                <Link ref={ownersCta} href={mercadoInscriptionPath()} className={styles.btnCream}>
                  {MERCADO_REGISTER_LABEL}
                </Link>
                <p className={styles.help}>
                  ¿Prefieres que te ayudemos?{' '}
                  <a href={HELP_HREF} target="_blank" rel="noopener noreferrer">
                    Escribe SIGUA al <span className={styles.phoneOnDark}>3222-6773</span>
                  </a>
                </p>
              </div>
              <figure className={styles.sample} aria-label="Ejemplo de cómo se ve la página de un negocio">
                <div className={styles.sampleArt}>
                  <SceneDrawing scene="sopa" size={150} />
                </div>
                <figcaption className={styles.sampleText}>
                  <span className={styles.sampleName}>Tu comedor aquí</span>
                  <span className={styles.sampleLine}>Fotos, horario y cómo llegar</span>
                  <span className={styles.sampleButton} aria-hidden="true">
                    Escribir por WhatsApp
                  </span>
                </figcaption>
              </figure>
            </div>
          </section>

          <section id="como-funciona" className={styles.section} aria-labelledby="como-titulo">
            <div className={styles.inner}>
              <h2 id="como-titulo" className={styles.h2}>
                {MERCADO_HOME_COPY.howItWorksTitle}
              </h2>
              <div className={styles.howGrid}>
                {[
                  { id: 'como-comprar', title: 'Para vecinos', steps: MERCADO_HOW_IT_WORKS_STEPS },
                  { id: 'como-funciona-negocios', title: 'Para dueños', steps: MERCADO_LISTING_STEPS },
                ].map((column) => (
                  <div key={column.id} id={column.id} className={styles.howColumn}>
                    <h3 className={styles.h3}>{column.title}</h3>
                    <ol className={styles.steps}>
                      {column.steps.map((step) => (
                        <li key={step.n}>
                          <span className={styles.stepNumber} aria-hidden="true">
                            {step.n}
                          </span>
                          <span>
                            <strong>{step.title}</strong>
                            {step.body}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section id="por-que" className={`${styles.band} ${styles.yellow}`} aria-labelledby="por-que-titulo">
            <div className={styles.inner}>
              <h2 id="por-que-titulo" className={styles.h2}>
                {MERCADO_HOME_COPY.reasonsTitle}
              </h2>
              <ul className={styles.reasons}>
                {MERCADO_HOME_COPY.reasons.map((reason, index) => (
                  <li key={reason.title} className={styles.reason}>
                    <SceneDrawing scene={REASON_ART[index]!} size={88} />
                    <h3 className={styles.h3}>{reason.title}</h3>
                    <p>{reason.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="mercado-san-pablo" className={`${styles.band} ${styles.green}`} aria-labelledby="mercado-titulo">
            <div className={`${styles.inner} ${styles.marketGrid}`}>
              <div className={styles.marketText}>
                <h2 id="mercado-titulo" className={styles.h2}>
                  {MERCADO_HOME_COPY.sanPabloTitle}
                </h2>
                <dl className={styles.marketFacts}>
                  <div>
                    <dt>Horario</dt>
                    <dd>
                      Lunes a sábado de <span className={styles.nowrap}>5:00 a. m. a 4:00 p. m.</span>
                    </dd>
                    <dd>
                      Domingo de <span className={styles.nowrap}>6:00 a. m. a 12:00 p. m.</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Ubicación</dt>
                    <dd>A 100 metros de la Plaza la Amistad.</dd>
                  </div>
                </dl>
                <div className={styles.buttonRow}>
                  <Link href={mercadoV2HomePath()} className={styles.btnCream}>
                    {MERCADO_HOME_COPY.sanPabloCta}
                  </Link>
                  <a href={MERCADO_GEO.mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.btnOutlineLight}>
                    Ver en Maps
                  </a>
                </div>
              </div>
              <div className={`${styles.photoSlot} ${styles.marketPhoto}`}>Foto vertical del {SAN_PABLO_MARKET.shortName}</div>
            </div>
          </section>

          <section id="planes" className={styles.section} aria-labelledby="planes-titulo">
            <div className={styles.inner}>
              <h2 id="planes-titulo" className={styles.h2}>
                Planes
              </h2>
              <div className={styles.plans}>
                <article className={`${styles.plan} ${styles.planBasic}`}>
                  <h3 className={styles.h3}>{plans.basic.title}</h3>
                  <p className={styles.planPrice}>{plans.basic.price}</p>
                  <ul className={styles.planList}>
                    {BASIC_FEATURES.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <Link href={mercadoInscriptionPath()} className={styles.btnBrand}>
                    {MERCADO_REGISTER_LABEL}
                  </Link>
                </article>
                <article className={styles.plan}>
                  <h3 className={styles.h3}>{plans.featured.title}</h3>
                  <p className={styles.planPrice}>{plans.featured.price}</p>
                  <ul className={styles.planList}>
                    <li>Todo lo del plan Básico</li>
                    <li>Tu negocio sale antes en las listas durante un año</li>
                  </ul>
                  <Link href={mercadoInscriptionPath()} className={styles.btnOutline}>
                    Elegir el Destacado
                  </Link>
                </article>
              </div>
              <p className={styles.planNote}>{plans.note}</p>
            </div>
          </section>

          <section className={`${styles.band} ${styles.withAwning} ${styles.yellow} ${styles.closing}`} aria-labelledby="cierre-titulo">
            <Awning left="orange" right="green" className={styles.bandAwning} />
            <div className={styles.inner}>
              <h2 id="cierre-titulo" className={styles.h2}>
                {MERCADO_HOME_COPY.closingTitle}
              </h2>
              <div className={styles.buttonRow}>
                <Link href={mercadoInscriptionPath()} className={styles.btnBrand}>
                  {MERCADO_REGISTER_LABEL}
                </Link>
                <a href={RECOMMEND_HREF} target="_blank" rel="noopener noreferrer" className={styles.btnWhatsapp}>
                  Recomienda uno por WhatsApp
                </a>
              </div>
            </div>
          </section>
      </SiguaChrome>
    </>
  )
}

export const getStaticProps: GetStaticProps<MercadoHomeProps> = async () => {
  const resolved = await resolvePublicVendors(null)
  const vendors = resolved.vendors
  const directory = mercadoDirectoryJsonLd(vendors)
  // Every listed business also gets its own LocalBusiness entry.
  const businesses = vendors.map((vendor) => {
    const { '@context': _context, ...business } = mercadoVendorJsonLd(vendor)
    return business
  })

  return {
    props: {
      vendors,
      jsonLd: serializeJsonLd({ ...directory, '@graph': [...directory['@graph'], ...businesses] }),
      plans: {
        basic: MERCADO_PRESENCE_PLAN_COPY.basic,
        featured: MERCADO_PRESENCE_PLAN_COPY.featured_vip,
        note: MERCADO_PLAN_PAYMENT_NOTE,
      },
    },
    revalidate: MERCADO_ISR_REVALIDATE_SECONDS,
  }
}
