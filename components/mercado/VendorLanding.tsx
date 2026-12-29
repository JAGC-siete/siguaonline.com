import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import ClaimListingCta from './ClaimListingCta'
import { MERCADO_REGISTER_BODY, MERCADO_REGISTER_LABEL, MERCADO_REGISTER_TITLE } from './InscriptionCta'
import SiguaChrome from './SiguaChrome'
import { BankIcon, CashIcon, CategoryArt, ClockIcon, PinIcon } from './SiguaArt'
import { trackContact } from './VendorWhatsAppButton'
import styles from './sigua-home.module.css'
import { vendorHowToBuy, vendorOfferHeading } from '../../lib/mercado/buy-flow'
import { hasCategoryPage, VENDOR_CATEGORY_LABEL } from '../../lib/mercado/categories'
import { mapsSearchUrl } from '../../lib/mercado/jsonld'
import { isInSanPabloMarket } from '../../lib/mercado/location'
import { VENDOR_PAYMENT_METHOD_LABEL } from '../../lib/mercado/payments'
import { mercadoCategoryPath, mercadoHomePath, mercadoInscriptionPath } from '../../lib/mercado/paths'
import { mercadoStaticSrc } from '../../lib/mercado/assets'
import type { PublicVendorCard, VendorPaymentMethod } from '../../lib/mercado/schema'
import { vendorPhoneHref, vendorReservationHref, vendorWhatsAppLabel } from '../../lib/mercado/whatsapp'

const PAYMENT_ICON: Record<VendorPaymentMethod, typeof CashIcon> = {
  efectivo: CashIcon,
  transferencia_bac: BankIcon,
}

function Chevron() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
      <path d="M4 2L8 6L4 10" fill="none" stroke="#2A1810" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** WhatsApp and phone in the brand buttons. `short` drops the number for the phone bar. */
function ContactLinks({ vendor, short = false }: { vendor: PublicVendorCard; short?: boolean }) {
  const whatsappHref = vendorReservationHref(vendor)
  return (
    <>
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
          {short ? (
            'Llamar'
          ) : (
            <span>
              Llamar al <span className={styles.phone}>{vendor.phone}</span>
            </span>
          )}
        </a>
      )}
    </>
  )
}

export default function VendorLanding({ vendor }: { vendor: PublicVendorCard }) {
  const category = vendor.category
  const categoryLabel = VENDOR_CATEGORY_LABEL[category]
  const steps = vendorHowToBuy(vendor)
  const hasContact = Boolean(vendorReservationHref(vendor) || vendor.phone)
  const inMarket = isInSanPabloMarket(vendor)
  const location = inMarket ? vendor.stallLocation : vendor.address
  const mapUrl =
    vendor.latitude !== null && vendor.longitude !== null
      ? mapsSearchUrl(vendor.latitude, vendor.longitude)
      : null
  const hasLocation = Boolean(location || mapUrl)
  const [cover, ...morePhotos] = vendor.gallery
  const logoSrc = vendor.logoUrl ? mercadoStaticSrc(vendor.logoUrl) : null

  // The phone bar repeats the buttons under the name, so it waits until they scroll away.
  const actions = useRef<HTMLDivElement>(null)
  const [actionsVisible, setActionsVisible] = useState(true)
  useEffect(() => {
    const target = actions.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setActionsVisible(Boolean(entry?.isIntersecting)))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  return (
    <SiguaChrome
      sticky={
        hasContact ? (
          <div className={styles.stickyRow}>
            <ContactLinks vendor={vendor} short />
          </div>
        ) : undefined
      }
      stickyHidden={hasContact && actionsVisible}
    >
      <article className={styles.listing}>
        <div className={styles.listingInner}>
          <nav aria-label="Ruta de navegación">
            <ol className={styles.crumbs}>
              <li>
                <Link href={mercadoHomePath()}>Volver al directorio</Link>
              </li>
              {hasCategoryPage(category) && (
                <li>
                  <Chevron />
                  <Link href={mercadoCategoryPath(category)}>{categoryLabel}</Link>
                </li>
              )}
            </ol>
          </nav>

          <header className={styles.listingHero}>
            {cover ? (
              <img
                src={mercadoStaticSrc(cover.src)}
                alt={cover.alt}
                width={1280}
                height={800}
                fetchPriority="high"
                className={styles.cardPhoto}
              />
            ) : logoSrc ? (
              <div className={styles.listingSlot}>
                <img src={logoSrc} alt={vendor.name} width={160} height={160} className={styles.listingSlotLogo} />
              </div>
            ) : (
              hasCategoryPage(category) && (
                <div className={styles.listingSlot}>
                  <CategoryArt category={category} size={120} />
                </div>
              )
            )}
            <div className={styles.listingBody}>
              {cover && logoSrc && (
                <img src={logoSrc} alt={vendor.name} width={72} height={72} className={styles.listingLogo} />
              )}
              <p className={styles.cardCategory}>{categoryLabel}</p>
              <h1 className={styles.listingName}>{vendor.name}</h1>
              <p className={styles.listingLead}>{vendor.description}</p>
              {(hasContact || vendor.websiteUrl) && (
                <div ref={actions} className={styles.listingActions}>
                  <ContactLinks vendor={vendor} />
                  {vendor.websiteUrl && (
                    <a href={vendor.websiteUrl} target="_blank" rel="noopener" className={styles.btnOutline}>
                      Ver su página web
                    </a>
                  )}
                </div>
              )}
            </div>
          </header>

          {morePhotos.length > 0 && (
            <ul aria-label="Más fotos del negocio" className={styles.listingGallery}>
              {morePhotos.map((photo) => (
                <li key={photo.src}>
                  <img
                    src={mercadoStaticSrc(photo.src)}
                    alt={photo.alt}
                    width={400}
                    height={300}
                    loading="lazy"
                    decoding="async"
                  />
                </li>
              ))}
            </ul>
          )}

          {vendor.isUnclaimed && <ClaimListingCta vendor={vendor} />}

          <div className={styles.listingDetails}>
            {vendor.products.length > 0 && (
              <section className={`${styles.listingCard} ${styles.listingCardWide}`} aria-labelledby="vendor-products">
                <h2 id="vendor-products" className={styles.h3}>
                  {vendorOfferHeading(category)}
                </h2>
                <ul className={styles.chips}>
                  {vendor.products.map((product) => (
                    <li key={product}>{product}</li>
                  ))}
                </ul>
              </section>
            )}

            {hasLocation && (
              <section className={styles.listingCard} aria-labelledby="vendor-location">
                <h2 id="vendor-location" className={styles.h3}>
                  {inMarket ? 'Ubicación en el mercado' : vendor.address ? 'Dirección' : 'Ubicación'}
                </h2>
                {location && (
                  <p className={styles.cardMeta}>
                    <PinIcon className={styles.metaIcon} />
                    {location}
                  </p>
                )}
                {mapUrl && (
                  <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={styles.listingLink}>
                    Cómo llegar
                  </a>
                )}
              </section>
            )}

            {vendor.hoursNote && (
              <section className={styles.listingCard} aria-labelledby="vendor-hours">
                <h2 id="vendor-hours" className={styles.h3}>
                  Horario
                </h2>
                <p className={styles.cardMeta}>
                  <ClockIcon className={styles.metaIcon} />
                  {vendor.hoursNote}
                </p>
              </section>
            )}

            {vendor.paymentMethods.length > 0 && (
              <section className={styles.listingCard} aria-labelledby="vendor-payments">
                <h2 id="vendor-payments" className={styles.h3}>
                  Métodos de pago
                </h2>
                <ul className={styles.payments}>
                  {vendor.paymentMethods.map((method) => {
                    const Icon = PAYMENT_ICON[method]
                    return (
                      <li key={method}>
                        <Icon />
                        {VENDOR_PAYMENT_METHOD_LABEL[method]}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {steps.length > 0 && (
              <section className={`${styles.listingCard} ${styles.listingCardWide}`} aria-labelledby="vendor-how">
                <h2 id="vendor-how" className={styles.h3}>
                  Cómo comprar
                </h2>
                <ol className={styles.steps}>
                  {steps.map((step, index) => (
                    <li key={step.key}>
                      <span className={styles.stepNumber} aria-hidden="true">
                        {index + 1}
                      </span>
                      <span>
                        <strong>{step.title}</strong>
                        {step.body}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      </article>

      <section className={`${styles.band} ${styles.yellow} ${styles.closing}`} aria-labelledby="registro-titulo">
        <div className={styles.inner}>
          <h2 id="registro-titulo" className={styles.h2}>
            {MERCADO_REGISTER_TITLE}
          </h2>
          <p className={styles.bodyLarge}>{MERCADO_REGISTER_BODY}</p>
          <Link href={mercadoInscriptionPath()} className={styles.btnBrand}>
            {MERCADO_REGISTER_LABEL}
          </Link>
        </div>
      </section>
    </SiguaChrome>
  )
}
