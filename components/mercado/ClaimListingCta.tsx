import Link from 'next/link'
import { mercadoClaimPath, mercadoVendorPath } from '../../lib/mercado/paths'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import { SEO_BASE_URL } from '../../lib/mercado/site'
import { directoryCorrectionHref } from '../../lib/mercado/whatsapp'
import { useMercadoSitePublic } from './useMercadoSitePublic'

/** For listings built from public sources: say so, and let the owner take over or ask for changes. */
export default function ClaimListingCta({ vendor }: { vendor: Pick<PublicVendorCard, 'name' | 'slug'> }) {
  const { supportWhatsapp } = useMercadoSitePublic()
  // SEO_BASE_URL is the same on server and browser, so the link does not change on hydration.
  const listingUrl = `${SEO_BASE_URL}${mercadoVendorPath(vendor.slug)}`

  return (
    <aside className="mt-8 rounded-xl border border-amber-800/30 bg-amber-50 p-5" aria-labelledby="vendor-claim">
      <p className="text-sm text-stone-700">
        Tomamos estos datos de lo que el negocio publica. El dueño todavía no los ha confirmado.
      </p>
      <h2 id="vendor-claim" className="mt-3 text-lg font-bold text-stone-900">
        ¿Es tu negocio?
      </h2>
      <Link
        href={mercadoClaimPath(vendor.slug)}
        className="mt-2 flex min-h-12 w-full items-center justify-center rounded-xl bg-amber-900 px-5 py-3 font-bold text-white hover:bg-amber-950 sm:w-fit"
      >
        Actualiza tus datos
      </Link>
      <a
        href={directoryCorrectionHref(vendor.name, listingUrl, supportWhatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block text-sm text-stone-700 underline"
      >
        Escribir a Sigua Online por WhatsApp para corregir o quitar esta ficha
      </a>
    </aside>
  )
}
