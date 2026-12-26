import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '../ui/badge'
import { Card, CardContent } from '../ui/card'
import VendorContactButtons from './VendorWhatsAppButton'
import { VENDOR_CATEGORY_LABEL, type VendorCategory } from '../../lib/mercado/categories'
import { vendorLocationLine } from '../../lib/mercado/location'
import { mercadoVendorPath } from '../../lib/mercado/paths'
import { mercadoStaticSrc } from '../../lib/mercado/assets'
import { coverPhoto } from '../../lib/mercado/photos'
import { isOpenNow } from '../../lib/mercado/stall-status'
import type { PublicVendorCard } from '../../lib/mercado/schema'
import styles from './mercado.module.css'

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

/** The business logo, or a circle with its initials when it has none. */
export function VendorAvatar({
  vendor,
  size = 'card',
}: {
  vendor: Pick<PublicVendorCard, 'name' | 'logoUrl'>
  size?: 'card' | 'hero'
}) {
  const pixels = size === 'hero' ? 112 : 80
  const box = `${size === 'hero' ? 'h-28 w-28 text-2xl' : 'h-20 w-20 text-lg'} shrink-0 rounded-full ring-2 ring-[#c4a574] ring-offset-2`

  return vendor.logoUrl ? (
    <img
      src={mercadoStaticSrc(vendor.logoUrl)}
      alt={vendor.name}
      width={pixels}
      height={pixels}
      className={`${box} object-cover`}
    />
  ) : (
    <div aria-hidden className={`${box} flex items-center justify-center bg-[#efe6d8] font-bold text-[#2a1810]`}>
      {initials(vendor.name)}
    </div>
  )
}

export default function VendorCard({
  vendor,
  titleAs = 'h3',
}: {
  vendor: PublicVendorCard
  titleAs?: 'h3' | 'p'
}) {
  const category = vendor.category as VendorCategory
  // After mount: the page is cached (ISR), so the server's answer can be hours old.
  const [open, setOpen] = useState<boolean | null>(null)
  useEffect(() => setOpen(isOpenNow(vendor.hoursNote)), [vendor.hoursNote])
  const TitleTag = titleAs
  const location = vendorLocationLine(vendor)
  const cover = coverPhoto(vendor)

  return (
    <Card className={`${styles.vendorCard} group flex h-full flex-col overflow-hidden`}>
      {cover && (
        // The name below links to the same page; one link per card is enough for the keyboard.
        <Link href={mercadoVendorPath(vendor.slug)} tabIndex={-1} aria-hidden className="block">
          <img
            src={mercadoStaticSrc(cover.src)}
            alt=""
            width={640}
            height={400}
            loading="lazy"
            decoding="async"
            className="aspect-[16/10] w-full bg-[#efe6d8] object-cover"
          />
        </Link>
      )}
      <CardContent className="flex h-full flex-col gap-4 p-5">
        <div className="flex items-start gap-4">
          {(vendor.logoUrl || !cover) && <VendorAvatar vendor={vendor} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Badge className="w-fit border border-[#e7e0d4] bg-[#efe6d8] text-[#2a1810]">
                {VENDOR_CATEGORY_LABEL[category]}
              </Badge>
              {open !== null && (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    open ? 'bg-green-100 text-green-800' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {open ? 'Abierto ahora' : 'Cerrado ahora'}
                </span>
              )}
            </div>
            <Link href={mercadoVendorPath(vendor.slug)} className="mt-2 block">
              <TitleTag className="text-xl font-bold text-[#2a1810] group-hover:underline">{vendor.name}</TitleTag>
            </Link>
          </div>
        </div>
        <p className="line-clamp-4 flex-1 text-sm leading-relaxed text-stone-600">{vendor.description}</p>
        {vendor.products.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {vendor.products.slice(0, 5).map((product) => (
              <li
                key={product}
                className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700"
              >
                {product}
              </li>
            ))}
          </ul>
        )}
        {location && (
          <p className="flex items-center gap-2 text-sm text-stone-500">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            {location}
          </p>
        )}
        <VendorContactButtons vendor={vendor} />
      </CardContent>
    </Card>
  )
}
