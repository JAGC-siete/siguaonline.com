import { Banknote, Handshake, Landmark, MapPin, MessageCircle, ShoppingBag } from 'lucide-react'
import { Badge } from '../ui/badge'
import { MercadoInscriptionCompactCta } from './InscriptionCta'
import { VendorAvatar } from './VendorCard'
import VendorContactButtons from './VendorWhatsAppButton'
import ClaimListingCta from './ClaimListingCta'
import { isServiceCategory, vendorHowToBuy } from '../../lib/mercado/buy-flow'
import { hasCategoryPage, VENDOR_CATEGORY_LABEL } from '../../lib/mercado/categories'
import { mapsSearchUrl } from '../../lib/mercado/jsonld'
import { isInSanPabloMarket } from '../../lib/mercado/location'
import { VENDOR_PAYMENT_METHOD_LABEL } from '../../lib/mercado/payments'
import { mercadoCategoryPath, mercadoHomePath } from '../../lib/mercado/paths'
import { mercadoStaticSrc } from '../../lib/mercado/assets'
import type { GalleryPhoto } from '../../lib/mercado/photos'
import type { PublicVendorCard, VendorPaymentMethod } from '../../lib/mercado/schema'
import Link from 'next/link'
import styles from './mercado.module.css'

const STEP_ICON = {
  write: MessageCircle,
  agree: Handshake,
  receive: ShoppingBag,
} as const

const PAYMENT_ICON: Record<VendorPaymentMethod, typeof Banknote> = {
  efectivo: Banknote,
  transferencia_bac: Landmark,
}

/** The cover large, the rest in a row below it. */
function VendorPhotos({ photos }: { photos: GalleryPhoto[] }) {
  const [cover, ...rest] = photos
  return (
    <section aria-label="Fotos del negocio" className="mt-5 grid gap-2">
      <img
        src={mercadoStaticSrc(cover!.src)}
        alt={cover!.alt}
        width={1280}
        height={800}
        fetchPriority="high"
        className="aspect-[4/3] w-full rounded-xl bg-[#efe6d8] object-cover sm:aspect-[16/9]"
      />
      {rest.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {rest.map((photo) => (
            <li key={photo.src}>
              <img
                src={mercadoStaticSrc(photo.src)}
                alt={photo.alt}
                width={400}
                height={300}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-lg bg-[#efe6d8] object-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function VendorLanding({ vendor }: { vendor: PublicVendorCard }) {
  const category = vendor.category
  const categoryLabel = VENDOR_CATEGORY_LABEL[category]
  const isService = isServiceCategory(category)
  const steps = vendorHowToBuy(vendor)
  const hasContact = Boolean(vendor.whatsapp || vendor.phone)
  const location = isInSanPabloMarket(vendor) ? vendor.stallLocation : vendor.address
  const mapUrl =
    vendor.latitude !== null && vendor.longitude !== null
      ? mapsSearchUrl(vendor.latitude, vendor.longitude)
      : null
  const hasLocation = Boolean(location || mapUrl)

  return (
    <article className={`mx-auto max-w-3xl px-4 py-12 ${styles.vendorLanding}`}>
      <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href={mercadoHomePath()} className="text-amber-900 underline">
          Volver al directorio
        </Link>
        {hasCategoryPage(category) && (
          <>
            <span aria-hidden className="text-stone-500">
              /
            </span>
            <Link href={mercadoCategoryPath(category)} className="text-amber-900 underline">
              {categoryLabel}
            </Link>
          </>
        )}
      </nav>

      {vendor.gallery.length > 0 && <VendorPhotos photos={vendor.gallery} />}

      <header className="mt-6 flex flex-col items-start gap-5 sm:flex-row">
        {(vendor.logoUrl || vendor.gallery.length === 0) && <VendorAvatar vendor={vendor} size="hero" />}
        <div className="min-w-0">
          <Badge className="border-amber-800/20 bg-amber-50 text-amber-900">{categoryLabel}</Badge>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-stone-900">{vendor.name}</h1>
          <p className="mt-4 text-lg text-stone-600">{vendor.description}</p>
          {vendor.websiteUrl && (
            <a
              href={vendor.websiteUrl}
              target="_blank"
              rel="noopener"
              className="mt-3 block w-fit font-semibold text-amber-900 underline"
            >
              Ver su página web
            </a>
          )}
        </div>
      </header>

      {vendor.isUnclaimed && <ClaimListingCta vendor={vendor} />}

      {vendor.products.length > 0 && (
        <section className="mt-8" aria-labelledby="vendor-products">
          <h2 id="vendor-products" className="text-xl font-semibold text-stone-900">
            {isService ? 'Servicios' : 'Productos principales'}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {vendor.products.map((product) => (
              <li
                key={product}
                className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-sm font-medium text-stone-800"
              >
                {product}
              </li>
            ))}
          </ul>
        </section>
      )}

      {hasContact && (
        <div className="mt-8">
          <VendorContactButtons vendor={vendor} size="hero" />
        </div>
      )}

      {vendor.paymentMethods.length > 0 && (
        <section className="mt-8 rounded-xl border border-stone-200 bg-white p-5" aria-labelledby="vendor-payments">
          <h2 id="vendor-payments" className="text-sm font-medium text-stone-500">
            Métodos de pago
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {vendor.paymentMethods.map((method) => {
              const Icon = PAYMENT_ICON[method]
              return (
                <li key={method} className="flex items-center gap-3 rounded-lg bg-stone-50 px-3 py-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-900">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="font-semibold text-stone-900">{VENDOR_PAYMENT_METHOD_LABEL[method]}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-sm text-stone-600">
            Aceptamos {vendor.paymentMethods.map((method) => VENDOR_PAYMENT_METHOD_LABEL[method]).join(' y ')}.
          </p>
        </section>
      )}

      {(hasLocation || vendor.hoursNote) && (
        <>
          <h2 className="mt-10 text-xl font-semibold text-stone-900">
            {hasLocation && vendor.hoursNote ? 'Ubicación y horario' : hasLocation ? 'Ubicación' : 'Horario'}
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {hasLocation && (
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <dt className="flex items-center gap-2 text-sm font-medium text-stone-500">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {isInSanPabloMarket(vendor) ? 'Ubicación en el mercado' : vendor.address ? 'Dirección' : 'Ubicación'}
                </dt>
                <dd className="mt-1 text-stone-900">
                  {location}
                  {mapUrl && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block w-fit font-semibold text-amber-900 underline"
                    >
                      Cómo llegar
                    </a>
                  )}
                </dd>
              </div>
            )}
            {vendor.hoursNote && (
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <dt className="text-sm font-medium text-stone-500">Horario</dt>
                <dd className="mt-1 text-stone-900">{vendor.hoursNote}</dd>
              </div>
            )}
          </dl>
        </>
      )}

      {steps.length > 0 && (
        <section className="mt-10" aria-labelledby="vendor-how">
          <h2 id="vendor-how" className="text-xl font-semibold text-stone-900">
            Cómo comprar
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = STEP_ICON[step.key]
              return (
                <li key={step.key} className="rounded-xl border border-stone-200 bg-white p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-xs">
                      {index + 1}
                    </span>
                    <Icon className="h-4 w-4" aria-hidden />
                    {step.title}
                  </p>
                  <p className="mt-3 text-sm text-stone-600">{step.body}</p>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <MercadoInscriptionCompactCta />

      {hasContact && (
        <div className={styles.stickyReserve}>
          <VendorContactButtons vendor={vendor} size="bar" />
        </div>
      )}
    </article>
  )
}
