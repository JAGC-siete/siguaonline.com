/**
 * Solicitud pública de registro de negocio (/inscripcion) y reclamo de una ficha que ya existe
 * (/inscripcion?negocio=<slug>). Sin cuenta, sin cobro en línea, sin publicación automática.
 */

import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import InscriptionForm from '../../components/mercado/InscriptionForm'
import MercadoPublicShell from '../../components/mercado/MercadoPublicShell'
import { useMercadoSitePublic } from '../../components/mercado/useMercadoSitePublic'
import { MERCADO_SEO } from '../../lib/mercado/home'
import { mercadoInscriptionHelpHref } from '../../lib/mercado/inscription-schema'
import {
  mercadoInscriptionCanonical,
  mercadoInscriptionDescription,
  mercadoInscriptionTitle,
} from '../../lib/mercado/meta'
import {
  MERCADO_CLAIM_QUERY,
  mercadoHomePath,
  mercadoInscriptionPath,
  mercadoVendorPath,
} from '../../lib/mercado/paths'
import { vendorSlugSchema } from '../../lib/mercado/schema'
import { resolvePublicVendor } from '../../lib/mercado/vendors-db'

type ClaimState =
  | { kind: 'none' }
  | { kind: 'claim'; slug: string; name: string }
  | { kind: 'already_claimed'; name: string }
  | { kind: 'not_found' }
  | { kind: 'unavailable' }

interface InscriptionPageProps {
  claimState: ClaimState
}

const linkClass = 'font-semibold text-amber-900 underline'

function ClaimNotice({ claimState }: { claimState: ClaimState }) {
  const { supportWhatsapp } = useMercadoSitePublic()
  if (claimState.kind === 'not_found') {
    return (
      <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-stone-800">
        No encontramos en el directorio el negocio de ese enlace. Puedes registrarlo con este
        formulario.
      </p>
    )
  }
  if (claimState.kind === 'unavailable') {
    return (
      <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-stone-800">
        No pudimos abrir los datos de ese negocio en este momento. Vuelve a cargar esta página en unos
        minutos. Este formulario es para registrar un negocio nuevo.
      </p>
    )
  }
  if (claimState.kind === 'already_claimed') {
    const helpHref = mercadoInscriptionHelpHref(
      `Hola, el negocio ${claimState.name} aparece con un dueño confirmado en ${MERCADO_SEO.domain} y creo que es un error.`,
      supportWhatsapp
    )
    return (
      <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-stone-800">
        <strong>{claimState.name}</strong> ya tiene un dueño confirmado en el directorio. Si es un
        error,{' '}
        <a href={helpHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
          escríbenos por WhatsApp
        </a>
        . Para registrar otro negocio, usa este formulario.
      </p>
    )
  }
  return null
}

export default function MercadoInscriptionPage({ claimState }: InscriptionPageProps) {
  const title = mercadoInscriptionTitle()
  const description = mercadoInscriptionDescription()
  const canonical = mercadoInscriptionCanonical()
  const claim = claimState.kind === 'claim' ? claimState : null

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
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <MercadoPublicShell>
        <article className="mx-auto max-w-2xl px-4 py-12">
          <Link href={mercadoHomePath()} className="text-sm text-amber-900 underline">
            Volver al directorio
          </Link>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
            {claim ? `Actualiza los datos de ${claim.name}` : 'Registra tu negocio gratis'}
          </h1>
          {claim ? (
            <>
              <p className="mt-4 leading-relaxed text-stone-700">
                Este negocio{' '}
                <Link href={mercadoVendorPath(claim.slug)} className={linkClass}>
                  ya tiene una página en el directorio
                </Link>
                . Si es tuyo, llena estos datos. Revisamos tu solicitud antes de cambiar la página.
              </p>
              <p className="mt-3 text-stone-700">
                ¿Buscabas registrar otro?{' '}
                <Link href={mercadoInscriptionPath()} className={linkClass}>
                  Registra un negocio diferente
                </Link>
              </p>
            </>
          ) : (
            <p className="mt-4 leading-relaxed text-stone-700">
              Llena estos datos para que tu negocio de Siguatepeque tenga su propia página en{' '}
              {MERCADO_SEO.name}. No necesitas crear una cuenta.
            </p>
          )}
          <ClaimNotice claimState={claimState} />
          <div className="mt-8">
            {/* key: moving between a claim and a new business must not keep what was typed. */}
            <InscriptionForm key={claim?.slug ?? 'new'} claim={claim} />
          </div>
        </article>
      </MercadoPublicShell>
    </>
  )
}

async function resolveClaimState(raw: string | string[] | undefined): Promise<ClaimState> {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return { kind: 'none' }
  const slug = vendorSlugSchema.safeParse(value)
  if (!slug.success) return { kind: 'not_found' }
  try {
    const { vendor } = await resolvePublicVendor(slug.data)
    if (!vendor) return { kind: 'not_found' }
    if (!vendor.isUnclaimed) return { kind: 'already_claimed', name: vendor.name }
    return { kind: 'claim', slug: vendor.slug, name: vendor.name }
  } catch {
    return { kind: 'unavailable' }
  }
}

export const getServerSideProps: GetServerSideProps<InscriptionPageProps> = async (ctx) => ({
  props: { claimState: await resolveClaimState(ctx.query[MERCADO_CLAIM_QUERY]) },
})
