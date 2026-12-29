import { useMemo, useState, type FormEvent } from 'react'
import type { GetStaticPaths, GetStaticProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import LandingRenderer from '../../components/landings/LandingRenderer'
import { bodyFont, displayFont } from '../../components/magnet/home/fonts'
import { focusRing, primaryButton } from '../../components/magnet/home/ui'
import { DEMO_LOCAL_CATALOGS } from '../../lib/magnet/demo-local'
import { EXAMPLE_BAND_COPY, HOME_EXAMPLE_IDS, type HomeExampleId } from '../../lib/magnet/home'
import { buildWebycitasPreviewPage } from '../../lib/magnet/preview'
import { cn } from '../../lib/utils'
import type { PublicLandingPage } from '../../types/landing'

interface Props {
  rubro: HomeExampleId
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: HOME_EXAMPLE_IDS.map((rubro) => ({ params: { rubro } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: { rubro: params?.rubro as HomeExampleId },
})

/** The template's quotes are part of the example, never Webycitas reviews: say so in their title. */
function markTestimonialsAsExample(page: PublicLandingPage): PublicLandingPage {
  return {
    ...page,
    content: {
      ...page.content,
      blocks: page.content.blocks.map((block) =>
        block.kind === 'testimonials'
          ? { ...block, title: `${block.title}${EXAMPLE_BAND_COPY.testimonialsSuffix}` }
          : block
      ),
    },
  }
}

export default function ExamplePage({ rubro }: Props) {
  const [blockedSubmit, setBlockedSubmit] = useState(false)
  const page = useMemo(
    () => markTestimonialsAsExample(buildWebycitasPreviewPage({ rubro, businessName: '', city: '', phone: '' })),
    [rubro]
  )
  const label = DEMO_LOCAL_CATALOGS[rubro].label

  // Booking and order forms on an example would write to a site that doesn't exist.
  function stopExampleSubmit(event: FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    setBlockedSubmit(true)
  }

  return (
    <div className={cn(displayFont.variable, bodyFont.variable)}>
      <Head>
        <title>{`Ejemplo de página para ${label.toLowerCase()} | Webycitas`}</title>
        <meta name="robots" content="noindex, follow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div role="region" aria-label="Aviso de ejemplo" className="sticky top-0 z-[60] border-b border-wyc-line bg-wyc-night font-body text-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link
            href="/#ejemplos"
            aria-label={EXAMPLE_BAND_COPY.back}
            className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-wyc-line hover:bg-white/5', focusRing)}
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </Link>
          <p className="min-w-0 flex-1 text-[15px] leading-snug">
            <span className="mr-2 hidden rounded-full bg-wyc-amber px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-wyc-night sm:inline-block">
              Ejemplo
            </span>
            {blockedSubmit ? (
              'En el ejemplo no se envían reservas ni pedidos.'
            ) : (
              <>
                <span className="font-bold text-wyc-amber-soft sm:hidden">{EXAMPLE_BAND_COPY.textShort}</span>
                <span className="hidden sm:inline">{EXAMPLE_BAND_COPY.text}</span>
              </>
            )}
          </p>
          <Link href="/#solicitud" className={cn(primaryButton, 'whitespace-nowrap px-4 text-[15px]')}>
            {EXAMPLE_BAND_COPY.cta}
          </Link>
        </div>
      </div>
      <div onSubmitCapture={stopExampleSubmit}>
        <LandingRenderer page={page} />
      </div>
    </div>
  )
}
