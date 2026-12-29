import MagnetChrome from './MagnetChrome'
import HomeHero from './home/HomeHero'
import HomeLeadForm from './home/HomeLeadForm'
import HomePricing from './home/HomePricing'
import {
  HomeExamples,
  HomeFaq,
  HomeFooter,
  HomeOffer,
  HomeProblems,
  HomeSteps,
  WhatsAppFloat,
} from './home/HomeSections'
import { generateBreadcrumbListSchema, generateWebPageSchema } from '../../lib/seo/schema'
import {
  DEMO_LOCAL_COPY,
  DEMO_LOCAL_PUBLIC_PATH,
  type WebycitasFormRubro,
  type WebycitasLeadRef,
} from '../../lib/magnet/demo-local'
import { homeFaqSchema, homeOrganizationSchema, homeServiceSchema } from '../../lib/magnet/home-seo'
import { trackCTAClick } from '../../lib/analytics/googleAds'

const copy = DEMO_LOCAL_COPY

function scrollToId(id: string, cta: string, location: string) {
  trackCTAClick(cta, location)
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function DemoLocalLanding({
  initialRubro = 'barberia',
  leadRef,
}: {
  initialRubro?: WebycitasFormRubro
  leadRef?: WebycitasLeadRef
}) {
  const webPageSchema = generateWebPageSchema({
    url: DEMO_LOCAL_PUBLIC_PATH,
    title: copy.seo.title,
    description: copy.seo.description,
  })
  const breadcrumbSchema = generateBreadcrumbListSchema([
    { name: 'Inicio', url: '/' },
    { name: 'Página para negocio local', url: DEMO_LOCAL_PUBLIC_PATH },
  ])
  const faqSchema = homeFaqSchema()

  return (
    <MagnetChrome
      title={copy.seo.title}
      description={copy.seo.description}
      keywords={copy.seo.keywords}
      canonicalPath={DEMO_LOCAL_PUBLIC_PATH}
      jsonLd={[
        webPageSchema,
        breadcrumbSchema,
        homeOrganizationSchema(),
        homeServiceSchema(),
        ...(faqSchema ? [faqSchema] : []),
      ]}
      ctaLabel={copy.form.submit}
    >
      <HomeHero
        leadRef={leadRef}
        onCta={() => scrollToId('solicitud', 'demo_local_probar_gratis', 'demo_local_hero')}
      />
      <HomeProblems />
      <HomeOffer onCta={() => scrollToId('precios', 'demo_local_propuesta', 'demo_local_offer')} />
      <HomeExamples />
      <HomeSteps />
      <HomePricing onCta={(planId) => scrollToId('solicitud', 'demo_local_precio', `demo_local_pack_${planId}`)} />
      <HomeFaq />
      <HomeLeadForm initialRubro={initialRubro} leadRef={leadRef} />
      <HomeFooter />
      <WhatsAppFloat />
    </MagnetChrome>
  )
}
