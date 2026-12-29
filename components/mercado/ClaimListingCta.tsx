import Link from 'next/link'
import { mercadoClaimPath, mercadoVendorPath } from '../../lib/mercado/paths'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import { SEO_BASE_URL } from '../../lib/mercado/site'
import { directoryCorrectionHref } from '../../lib/mercado/whatsapp'
import { useMercadoSitePublic } from './useMercadoSitePublic'
import styles from './sigua-home.module.css'

/** For listings built from public sources: say so, and let the owner take over or ask for changes. */
export default function ClaimListingCta({ vendor }: { vendor: Pick<PublicVendorCard, 'name' | 'slug'> }) {
  const { supportWhatsapp } = useMercadoSitePublic()
  // SEO_BASE_URL is the same on server and browser, so the link does not change on hydration.
  const listingUrl = `${SEO_BASE_URL}${mercadoVendorPath(vendor.slug)}`

  return (
    <aside className={styles.claim} aria-labelledby="vendor-claim">
      <p>Tomamos estos datos de lo que el negocio publica. El dueño todavía no los ha confirmado.</p>
      <h2 id="vendor-claim" className={styles.h3}>
        ¿Es tu negocio?
      </h2>
      <Link href={mercadoClaimPath(vendor.slug)} className={styles.btnBrand}>
        Actualiza tus datos
      </Link>
      <a
        href={directoryCorrectionHref(vendor.name, listingUrl, supportWhatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.listingLink}
      >
        Escribir a Sigua Online por WhatsApp para corregir o quitar esta ficha
      </a>
    </aside>
  )
}
