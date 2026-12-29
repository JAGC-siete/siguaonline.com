import { useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { MapPinIcon } from '@heroicons/react/24/outline'
import MagnetChrome from './MagnetChrome'
import LivePreview from './LivePreview'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { generateBreadcrumbListSchema, generateWebPageSchema } from '../../lib/seo/schema'
import { PRIVACY_PUBLIC_PATH, TERMS_PUBLIC_PATH } from '../../lib/marketing/legal-paths'
import {
  DEMO_LOCAL_API_PATH,
  DEMO_LOCAL_CATALOGS,
  DEMO_LOCAL_COPY,
  DEMO_LOCAL_MARKETING_SOURCE,
  DEMO_LOCAL_PUBLIC_PATH,
  WEBYCITAS_LEAD_REF_NOTE,
  WEBYCITAS_MODULE_PRICES,
  WEBYCITAS_PRICING_PACKS,
  WEBYCITAS_RETAIL_RUBROS,
  WEBYCITAS_SERVICE_RUBROS,
  catalogForRubro,
  demoLocalFieldErrors,
  isRetailRubro,
  parseDemoLocalLead,
  type DemoLocalService,
  type WebycitasFormRubro,
  type WebycitasLeadRef,
} from '../../lib/magnet/demo-local'
import { buildWebycitasPreviewPage } from '../../lib/magnet/preview'
import {
  buildMetaApiTrackingFields,
  createMetaEventId,
  trackDemoLocalLeadSubmit,
} from '../../lib/analytics/metaPixel'
import { trackCTAClick } from '../../lib/analytics/googleAds'

const copy = DEMO_LOCAL_COPY

const fieldClass =
  'input-glass h-10 w-full border-white/15 bg-white/5 text-white placeholder:text-white/50 disabled:cursor-not-allowed disabled:opacity-50'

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
  const [rubro, setRubro] = useState<WebycitasFormRubro>(initialRubro)
  const [draft, setDraft] = useState({ businessName: '', phone: '', city: '' })
  const catalog = catalogForRubro(rubro)
  const previewPage = useMemo(
    () =>
      buildWebycitasPreviewPage({
        rubro,
        businessName: draft.businessName,
        city: draft.city,
        phone: draft.phone,
      }),
    [rubro, draft]
  )

  const webPageSchema = generateWebPageSchema({
    url: DEMO_LOCAL_PUBLIC_PATH,
    title: copy.seo.title,
    description: copy.seo.description,
  })
  const breadcrumbSchema = generateBreadcrumbListSchema([
    { name: 'Inicio', url: '/' },
    { name: 'Página para negocio local', url: DEMO_LOCAL_PUBLIC_PATH },
  ])

  return (
    <MagnetChrome
      title={copy.seo.title}
      description={copy.seo.description}
      keywords={copy.seo.keywords}
      canonicalPath={DEMO_LOCAL_PUBLIC_PATH}
      jsonLd={[webPageSchema, breadcrumbSchema]}
      ctaLabel={copy.form.submit}
    >

      <section className="relative overflow-hidden px-4 sm:px-6 pt-6 sm:pt-10 pb-10 sm:pb-16">
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          <div>
            {leadRef ? (
              <p className="mb-5 inline-flex max-w-full items-center rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm leading-snug text-white/75">
                {WEBYCITAS_LEAD_REF_NOTE[leadRef]}
              </p>
            ) : null}
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              {copy.hero.headline}
            </h1>
            <p className="mt-5 max-w-2xl text-base text-white/75 sm:text-lg">
              {copy.hero.subheadlineLead}{' '}
              <strong className="font-semibold text-white">{copy.hero.subheadlineFeatures}</strong>{' '}
              {copy.hero.subheadlineTail}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                className="min-h-[48px] bg-green-600 px-6 text-base font-semibold hover:bg-green-700"
                onClick={() => scrollToId('solicitud', 'demo_local_probar_gratis', 'demo_local_hero')}
              >
                {copy.hero.ctaPrimary}
              </Button>
            </div>
          </div>

          <div className="glass-modern relative overflow-hidden rounded-2xl p-5 sm:p-6">
            <p className="text-lg font-semibold text-white">“{catalog.mapsQuery}”</p>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{copy.hero.mapsBenefit}</p>
            <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <MapPinIcon className="h-5 w-5 text-white/75" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{catalog.shopName}</p>
                  <p className="mt-1 text-sm text-white/60">{catalog.neighborhood}</p>
                  <p className="mt-1 text-sm text-white/60">{catalog.hours}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="problema" className="scroll-mt-28 px-4 sm:px-6 pb-12 sm:pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{copy.problem.title}</h2>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {copy.problem.items.map((item) => (
              <li key={item.title} className="glass-modern h-full rounded-2xl p-5 sm:p-6">
                <h3 className="mb-2 text-lg font-semibold leading-snug text-white">{item.title}</h3>
                <p className="text-sm leading-relaxed text-white/75">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-28 px-4 sm:px-6 pb-12 sm:pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{copy.offer.title}</h2>
          </div>
          <ul className="grid gap-4 md:grid-cols-6">
            {copy.offer.steps.map((step, index) => {
              const badge = 'badge' in step ? step.badge : undefined
              return (
                // 3 core steps on the first row, the optional modules split the second
                <li
                  key={step.title}
                  className={`glass-modern relative h-full rounded-2xl p-5 sm:p-6 ${index < 3 ? 'md:col-span-2' : 'md:col-span-3'}`}
                >
                  <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-white/75">
                      {index + 1}
                    </span>
                    <h3 className="min-w-0 flex-1 text-lg font-semibold leading-snug text-white">{step.title}</h3>
                    {badge ? (
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200">
                        {badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-white/75">{step.body}</p>
                </li>
              )
            })}
          </ul>
          <div className="mt-8 flex justify-center">
            <Button
              type="button"
              size="lg"
              className="min-h-[48px] bg-green-600 px-6 text-base font-semibold hover:bg-green-700"
              onClick={() => scrollToId('precios', 'demo_local_propuesta', 'demo_local_offer')}
            >
              {copy.offer.cta}
            </Button>
          </div>
        </div>
      </section>

      <section id="precios" className="scroll-mt-28 px-4 sm:px-6 pb-12 sm:pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-3 text-center">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{copy.pricing.title}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/60">
              {copy.pricing.note}
            </p>
          </div>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {WEBYCITAS_PRICING_PACKS.map((pack) => {
              const badge = 'badge' in pack ? pack.badge : undefined
              return (
                <li key={pack.id} className="glass-modern relative flex h-full flex-col rounded-2xl p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-white">{pack.name}</h3>
                    {badge ? (
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200">
                        {badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-3xl font-bold tracking-tight text-white">
                    {pack.priceLabel}
                    <span className="ml-1 text-base font-medium text-white/60">{pack.period}</span>
                  </p>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-white/75">{pack.blurb}</p>
                  <Button
                    type="button"
                    size="lg"
                    className="mt-5 min-h-[44px] w-full bg-green-600 text-sm font-semibold hover:bg-green-700"
                    onClick={() =>
                      scrollToId('solicitud', 'demo_local_precio', `demo_local_pack_${pack.id}`)
                    }
                  >
                    {copy.pricing.cta}
                  </Button>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-center text-xs text-white/60">
            ¿Llevas tus cuentas? Suma contabilidad a cualquier plan: {WEBYCITAS_MODULE_PRICES.accounting}
          </p>
        </div>
      </section>

      <section id="solicitud" className="scroll-mt-28 px-4 sm:px-6 pb-12 sm:pb-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-8 text-center text-2xl font-bold text-white sm:text-3xl">{copy.form.title}</h2>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-10">
            <DemoLocalLeadForm
              selectedRubro={rubro}
              onRubroChange={setRubro}
              draft={draft}
              onDraftChange={setDraft}
              leadRef={leadRef}
            />
            <LivePreview page={previewPage} />
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>{copy.footer.blurb}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href={PRIVACY_PUBLIC_PATH} className="hover:text-white">
              {copy.form.privacy}
            </Link>
            <Link href={TERMS_PUBLIC_PATH} className="hover:text-white">
              {copy.form.terms}
            </Link>
          </div>
        </div>
      </footer>
    </MagnetChrome>
  )
}

function DemoLocalLeadForm({
  selectedRubro,
  onRubroChange,
  draft,
  onDraftChange,
  leadRef,
}: {
  selectedRubro: WebycitasFormRubro
  onRubroChange: (rubro: WebycitasFormRubro) => void
  draft: { businessName: string; phone: string; city: string }
  onDraftChange: (draft: { businessName: string; phone: string; city: string }) => void
  leadRef?: WebycitasLeadRef
}) {
  const retail = isRetailRubro(selectedRubro)
  const reduceMotion = useReducedMotion()
  const [isLoading, setIsLoading] = useState(false)
  const [successEmail, setSuccessEmail] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    ownerName: '',
    email: '',
    note: '',
    services: ['landing'] as DemoLocalService[],
    consent: false,
    website: '',
  })

  function patchDraft(patch: Partial<{ businessName: string; phone: string; city: string }>) {
    onDraftChange({ ...draft, ...patch })
  }

  function changeRubro(next: WebycitasFormRubro) {
    onRubroChange(next)
    if (isRetailRubro(next)) {
      setForm((prev) => ({
        ...prev,
        services: [
          'landing',
          ...prev.services.filter((s) => s !== 'landing' && s !== 'booking'),
        ],
      }))
    }
  }

  const labelClass = 'mb-1.5 block text-sm font-medium text-white/75'

  const payloadPreview = useMemo(
    () => ({
      ...form,
      businessName: draft.businessName,
      phone: draft.phone,
      city: draft.city,
      rubro: selectedRubro,
      services: retail
        ? ([
            'landing',
            ...form.services.filter((s) => s !== 'landing' && s !== 'booking'),
          ] as DemoLocalService[])
        : form.services,
      note: form.note.trim() || undefined,
      ref: leadRef,
    }),
    [form, draft, selectedRubro, retail, leadRef]
  )

  function toggleService(id: DemoLocalService) {
    setForm((prev) => {
      const selected = prev.services.includes(id)
      const services = selected ? prev.services.filter((item) => item !== id) : [...prev.services, id]
      return { ...prev, services }
    })
    setErrors((prev) => {
      if (!prev.services) return prev
      const next = { ...prev }
      delete next.services
      return next
    })
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseDemoLocalLead({ ...payloadPreview, consent: form.consent })
    if (!parsed.success) {
      setErrors(demoLocalFieldErrors(parsed.error))
      if (parsed.error.issues.some((issue) => issue.path[0] === 'services')) {
        document.getElementById('dl-services')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }

    setIsLoading(true)
    setErrors({})
    const metaEventId = createMetaEventId(DEMO_LOCAL_MARKETING_SOURCE)

    try {
      const resp = await fetch(DEMO_LOCAL_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          ...buildMetaApiTrackingFields(metaEventId),
        }),
      })
      const data = (await resp.json()) as { error?: string; success?: boolean; publicPath?: string | null }
      if (!resp.ok) {
        setErrors({ submit: data.error || 'No se pudo enviar la solicitud.' })
        return
      }

      if (!parsed.data.website?.trim()) {
        trackDemoLocalLeadSubmit({
          eventId: metaEventId,
          email: parsed.data.email,
          phone: parsed.data.phone,
          firstName: parsed.data.ownerName,
          rubro: parsed.data.rubro,
        })
      }
      if (data.publicPath) {
        window.location.assign(data.publicPath)
        return
      }
      setSuccessEmail(parsed.data.email)
    } catch {
      setErrors({ submit: 'No se pudo enviar. Revise su conexión e intente de nuevo.' })
    } finally {
      setIsLoading(false)
    }
  }

  if (successEmail) {
    return (
      <motion.div
        className="glass-modern rounded-2xl p-6 sm:p-7"
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        role="status"
      >
        <p className="text-lg font-semibold text-green-300">{copy.form.successTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/75">
          {copy.form.successBody} Enviamos confirmación a <strong className="text-white">{successEmail}</strong>.
        </p>
      </motion.div>
    )
  }

  return (
    <form
      action={DEMO_LOCAL_API_PATH}
      method="post"
      onSubmit={onSubmit}
      className="glass-modern space-y-4 rounded-2xl p-5 sm:p-7"
      noValidate
    >
      <div>
        <label htmlFor="dl-owner" className={labelClass}>
          Tu nombre
        </label>
        <Input
          id="dl-owner"
          className={fieldClass}
          autoComplete="name"
          value={form.ownerName}
          onChange={(e) => setForm((prev) => ({ ...prev, ownerName: e.target.value }))}
        />
        {errors.ownerName ? <p className="mt-1 text-xs text-red-300">{errors.ownerName}</p> : null}
      </div>
      <div>
        <label htmlFor="dl-business" className={labelClass}>
          Nombre del negocio
        </label>
        <Input
          id="dl-business"
          className={fieldClass}
          autoComplete="organization"
          value={draft.businessName}
          onChange={(e) => patchDraft({ businessName: e.target.value })}
        />
        {errors.businessName ? <p className="mt-1 text-xs text-red-300">{errors.businessName}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dl-email" className={labelClass}>
            Correo
          </label>
          <Input
            id="dl-email"
            type="email"
            className={fieldClass}
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          />
          {errors.email ? <p className="mt-1 text-xs text-red-300">{errors.email}</p> : null}
        </div>
        <div>
          <label htmlFor="dl-phone" className={labelClass}>
            WhatsApp / teléfono
          </label>
          <Input
            id="dl-phone"
            type="tel"
            className={fieldClass}
            autoComplete="tel"
            value={draft.phone}
            onChange={(e) => patchDraft({ phone: e.target.value })}
          />
          {errors.phone ? <p className="mt-1 text-xs text-red-300">{errors.phone}</p> : null}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dl-rubro" className={labelClass}>
            Tipo de negocio
          </label>
          <select
            id="dl-rubro"
            // .input-glass is unlayered CSS: its 12px padding beats py-0 and clips the text inside h-10
            className={`${fieldClass} !px-3 !py-0`}
            value={selectedRubro}
            onChange={(e) => changeRubro(e.target.value as WebycitasFormRubro)}
          >
            <optgroup label="Comercio">
              {WEBYCITAS_RETAIL_RUBROS.map((id) => (
                <option key={id} value={id}>
                  {DEMO_LOCAL_CATALOGS[id].label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Servicios con cita">
              {WEBYCITAS_SERVICE_RUBROS.map((id) => (
                <option key={id} value={id}>
                  {DEMO_LOCAL_CATALOGS[id].label}
                </option>
              ))}
            </optgroup>
          </select>
          {errors.rubro ? <p className="mt-1 text-xs text-red-300">{errors.rubro}</p> : null}
        </div>
        <div>
          <label htmlFor="dl-city" className={labelClass}>
            Ciudad o colonia
          </label>
          <Input
            id="dl-city"
            className={fieldClass}
            autoComplete="address-level2"
            value={draft.city}
            onChange={(e) => patchDraft({ city: e.target.value })}
          />
          {errors.city ? <p className="mt-1 text-xs text-red-300">{errors.city}</p> : null}
        </div>
      </div>
      <fieldset id="dl-services" className="space-y-3">
        <legend className={labelClass}>{copy.form.services.legend}</legend>
        <p className="text-sm text-white/60">
          {retail ? copy.form.services.hintRetail : copy.form.services.hint}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                id: 'landing' as const,
                title: copy.form.services.landingTitle,
                body: copy.form.services.landingBody,
              },
              ...(retail
                ? []
                : [
                    {
                      id: 'booking' as const,
                      title: copy.form.services.bookingTitle,
                      body: copy.form.services.bookingBody,
                    },
                  ]),
              {
                id: 'inventory' as const,
                title: copy.form.services.inventoryTitle,
                body: copy.form.services.inventoryBody,
              },
              {
                id: 'accounting' as const,
                title: copy.form.services.accountingTitle,
                body: copy.form.services.accountingBody,
              },
              {
                id: 'crm' as const,
                title: copy.form.services.crmTitle,
                body: copy.form.services.crmBody,
              },
            ] as const
          ).map((option) => {
                const checked =
                  retail && option.id === 'landing' ? true : form.services.includes(option.id)
                return (
                  <label
                    key={option.id}
                    htmlFor={`dl-service-${option.id}`}
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      checked
                        ? 'border-green-400/40 bg-green-500/10'
                        : 'border-white/15 bg-white/5 hover:border-white/30'
                    }`}
                  >
                    <input
                      id={`dl-service-${option.id}`}
                      type="checkbox"
                      className="mt-1 h-4 w-4 shrink-0 rounded border-white/20 bg-white/10"
                      checked={checked}
                      disabled={retail && option.id === 'landing'}
                      onChange={() => toggleService(option.id)}
                    />
                <span>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-white">{option.title}</span>
                    <span className="text-xs font-medium text-white/60">
                      {WEBYCITAS_MODULE_PRICES[option.id]}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-white/60">{option.body}</span>
                </span>
              </label>
            )
          })}
        </div>
        <div
          className={`rounded-xl border border-dashed p-4 ${
            form.services.length > 0
              ? 'border-amber-400/40 bg-amber-400/10'
              : 'border-white/15 bg-white/[0.03]'
          }`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <div>
              <p className="text-sm font-semibold text-white">{copy.form.services.mapsTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/60">{copy.form.services.mapsBody}</p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200">
              {copy.form.services.mapsBadge}
            </span>
          </div>
        </div>
        {errors.services ? <p className="text-xs text-red-300">{errors.services}</p> : null}
      </fieldset>
      <div>
        <label htmlFor="dl-note" className={labelClass}>
          Qué ofreces (opcional)
        </label>
        <Textarea
          id="dl-note"
          className={`${fieldClass} min-h-[88px]`}
          value={form.note}
          onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
          placeholder={copy.form.notePlaceholder}
        />
        {errors.note ? <p className="mt-1 text-xs text-red-300">{errors.note}</p> : null}
      </div>
      <label className="flex items-start gap-3 text-sm text-white/75">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-white/20 bg-white/10"
          checked={form.consent}
          onChange={(e) => setForm((prev) => ({ ...prev, consent: e.target.checked }))}
        />
        <span>
          {copy.form.consent}{' '}
          <Link href={PRIVACY_PUBLIC_PATH} className="text-white underline underline-offset-2 hover:text-white/75">
            {copy.form.privacy}
          </Link>
          {' · '}
          <Link href={TERMS_PUBLIC_PATH} className="text-white underline underline-offset-2 hover:text-white/75">
            {copy.form.terms}
          </Link>
        </span>
      </label>
      {errors.consent ? <p className="text-xs text-red-300">{errors.consent}</p> : null}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="dl-website">Sitio web</label>
        <input
          id="dl-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
        />
      </div>
      {errors.submit ? <p className="text-sm text-red-300">{errors.submit}</p> : null}
      <Button type="submit" disabled={isLoading} className="min-h-[48px] w-full bg-green-600 text-base font-semibold hover:bg-green-700">
        {isLoading ? copy.form.submitting : copy.form.submit}
      </Button>
    </form>
  )
}
