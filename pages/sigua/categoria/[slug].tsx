/**
 * Category page (/categoria/[slug]). ISR for SEO + CDN.
 * With no active listings it stays reachable but noindex, so Google never ranks an empty list.
 */

import Head from 'next/head'
import Link from 'next/link'
import type { GetStaticPaths, GetStaticProps } from 'next'
import { MercadoInscriptionBanner } from '../../../components/mercado/InscriptionCta'
import MercadoPublicShell from '../../../components/mercado/MercadoPublicShell'
import VendorCard from '../../../components/mercado/VendorCard'
import styles from '../../../components/mercado/mercado.module.css'
import {
  VENDOR_CATEGORIES_WITH_PAGE,
  VENDOR_CATEGORY_LABEL,
  VENDOR_CATEGORY_SLUG,
  categoryFromSlug,
  hasCategoryPage,
  type VendorCategoryWithPage,
} from '../../../lib/mercado/categories'
import {
  MERCADO_CATEGORY_META,
  categoriesWithListings,
  mercadoCategoryCanonical,
  mercadoCategoryJsonLd,
} from '../../../lib/mercado/category-meta'
import { MERCADO_SEO } from '../../../lib/mercado/home'
import { serializeJsonLd } from '../../../lib/mercado/jsonld'
import { mercadoAssetUrl } from '../../../lib/mercado/meta'
import { mercadoCategoryPath, mercadoHomePath } from '../../../lib/mercado/paths'
import type { PublicVendorCard } from '../../../lib/mercado/schema'
import { MERCADO_ISR_REVALIDATE_SECONDS, resolvePublicVendors } from '../../../lib/mercado/vendors-db'

interface CategoryPageProps {
  category: VendorCategoryWithPage
  vendors: PublicVendorCard[]
  otherCategories: VendorCategoryWithPage[]
}

// Darker than --mercado-muted, which falls under 4.5:1 on the page background.
const TEXT_COLOR = '#57534e'

export default function MercadoCategoryPage({ category, vendors, otherCategories }: CategoryPageProps) {
  const { title, h1, description, intro } = MERCADO_CATEGORY_META[category]
  const canonical = mercadoCategoryCanonical(category)
  const ogImage = mercadoAssetUrl(MERCADO_SEO.heroImage)
  const jsonLd = mercadoCategoryJsonLd(category, vendors)

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content={vendors.length > 0 ? 'index, follow' : 'noindex, follow'} />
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
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8">
          <nav aria-label="Ruta" className="text-sm" style={{ color: TEXT_COLOR }}>
            <Link href={mercadoHomePath()} className="font-semibold underline">
              Negocios
            </Link>
            <span aria-hidden> / </span>
            <span aria-current="page">{VENDOR_CATEGORY_LABEL[category]}</span>
          </nav>
          <h1 className={`${styles.sectionTitle} mt-4`}>{h1}</h1>
          <p className="mb-8 mt-3 max-w-3xl" style={{ color: TEXT_COLOR }}>
            {intro}
          </p>

          {vendors.length === 0 ? (
            <div className={`${styles.panelLocal} text-center`} style={{ color: TEXT_COLOR }}>
              <p>
                Todavía no hay negocios publicados en esta categoría. Si tienes uno, puede ser el
                primero: regístralo aquí abajo.
              </p>
            </div>
          ) : (
            <>
              <h2 className="sr-only">Lista de negocios</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {vendors.map((vendor) => (
                  <VendorCard key={vendor.slug} vendor={vendor} />
                ))}
              </div>
            </>
          )}

          <nav aria-labelledby="otras-categorias" className="mt-12">
            <h2 id="otras-categorias" className={styles.groupTitle}>
              {otherCategories.length > 0 ? 'Otras categorías' : 'Sigue buscando'}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {otherCategories.map((key) => (
                <li key={key}>
                  <Link href={mercadoCategoryPath(key)} className={styles.categoryChip}>
                    {VENDOR_CATEGORY_LABEL[key]}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={mercadoHomePath()} className={styles.categoryChip}>
                  Todos los negocios
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <MercadoInscriptionBanner />
      </MercadoPublicShell>
    </>
  )
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: VENDOR_CATEGORIES_WITH_PAGE.map((category) => ({
      params: { slug: VENDOR_CATEGORY_SLUG[category] },
    })),
    fallback: 'blocking',
  }
}

export const getStaticProps: GetStaticProps<CategoryPageProps> = async (ctx) => {
  const raw = ctx.params?.slug
  const category = categoryFromSlug((Array.isArray(raw) ? raw[0] : raw) ?? '')
  if (!category) {
    return { notFound: true, revalidate: MERCADO_ISR_REVALIDATE_SECONDS }
  }

  const { vendors } = await resolvePublicVendors()

  return {
    props: {
      category,
      vendors: vendors.filter((vendor) => vendor.category === category),
      otherCategories: categoriesWithListings(vendors)
        .filter(hasCategoryPage)
        .filter((key) => key !== category),
    },
    revalidate: MERCADO_ISR_REVALIDATE_SECONDS,
  }
}
