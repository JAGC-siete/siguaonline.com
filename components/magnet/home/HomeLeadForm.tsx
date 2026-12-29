import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { Check, CheckCircle2 } from 'lucide-react'
import { Container, focusRing, outlineButtonDark, primaryButton } from './ui'
import { PRIVACY_PUBLIC_PATH, TERMS_PUBLIC_PATH } from '../../../lib/marketing/legal-paths'
import {
  DEMO_LOCAL_API_PATH,
  DEMO_LOCAL_CATALOGS,
  DEMO_LOCAL_COPY,
  DEMO_LOCAL_MARKETING_SOURCE,
  WEBYCITAS_MODULE_PRICES,
  WEBYCITAS_RETAIL_RUBROS,
  WEBYCITAS_SERVICE_RUBROS,
  demoLocalFieldErrors,
  isRetailRubro,
  parseDemoLocalLead,
  type DemoLocalService,
  type WebycitasFormRubro,
  type WebycitasLeadRef,
} from '../../../lib/magnet/demo-local'
import { HOME_FORM_COPY, HOME_HERO_COPY, parseHondurasPhone } from '../../../lib/magnet/home'
import {
  buildMetaApiTrackingFields,
  createMetaEventId,
  trackDemoLocalLeadSubmit,
} from '../../../lib/analytics/metaPixel'
import { cn } from '../../../lib/utils'

const copy = DEMO_LOCAL_COPY.form
const formCopy = HOME_FORM_COPY

const STEP1_FIELDS = ['rubro', 'businessName', 'city'] as const

const inputClass = cn(
  'h-12 w-full rounded-xl border bg-wyc-night px-4 text-base text-white placeholder:text-white/55 transition-colors duration-150',
  'focus:border-wyc-amber focus:outline-none focus-visible:ring-2 focus-visible:ring-wyc-amber/60'
)

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold text-white">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-white/60">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function describedBy(id: string, error?: string, hint?: boolean) {
  if (error) return `${id}-error`
  return hint ? `${id}-hint` : undefined
}

export default function HomeLeadForm({
  initialRubro,
  leadRef,
}: {
  initialRubro: WebycitasFormRubro
  leadRef?: WebycitasLeadRef
}) {
  const [step, setStep] = useState<1 | 2>(1)
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState<{ phone: string; publicPath: string | null } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    rubro: initialRubro,
    businessName: '',
    city: '',
    ownerName: '',
    phone: '',
    email: '',
    note: '',
    services: ['landing'] as DemoLocalService[],
    consent: false,
    website: '',
  })
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const stepChanged = useRef(false)

  // After a step change the clicked button is gone: move focus to the new step's heading.
  useEffect(() => {
    if (!stepChanged.current) return
    stepChanged.current = false
    stepHeadingRef.current?.focus()
  }, [step])
  const retail = isRetailRubro(form.rubro)

  function patch(next: Partial<typeof form>) {
    setForm((prev) => ({ ...prev, ...next }))
    setErrors((prev) => {
      const keys = Object.keys(next).filter((key) => key in prev)
      if (keys.length === 0) return prev
      const copyErrors = { ...prev }
      for (const key of keys) delete copyErrors[key]
      return copyErrors
    })
  }

  function changeRubro(next: WebycitasFormRubro) {
    patch({
      rubro: next,
      services: isRetailRubro(next)
        ? ['landing', ...form.services.filter((s) => s === 'inventory' || s === 'accounting')]
        : form.services,
    })
  }

  function toggleService(id: DemoLocalService) {
    const selected = form.services.includes(id)
    patch({ services: selected ? form.services.filter((item) => item !== id) : [...form.services, id] })
  }

  function buildPayload() {
    const phone = parseHondurasPhone(form.phone)
    return {
      ...form,
      phone: phone ?? form.phone,
      services: retail
        ? (['landing', ...form.services.filter((s) => s === 'inventory' || s === 'accounting')] as DemoLocalService[])
        : form.services,
      note: form.note.trim() || undefined,
      ref: leadRef,
    }
  }

  /** Same zod schema as the API, plus the stricter Honduran WhatsApp check on the client. */
  function validate(): Record<string, string> {
    const parsed = parseDemoLocalLead(buildPayload())
    const out = parsed.success ? {} : demoLocalFieldErrors(parsed.error)
    if (!parseHondurasPhone(form.phone)) out.phone = formCopy.whatsappError
    return out
  }

  function focusFirstError(found: Record<string, string>, order: readonly string[]) {
    const first = order.find((key) => found[key])
    if (first) document.getElementById(`hf-${first}`)?.focus()
  }

  function goNext() {
    const found = validate()
    const step1Errors = Object.fromEntries(STEP1_FIELDS.filter((key) => found[key]).map((key) => [key, found[key]]))
    if (Object.keys(step1Errors).length > 0) {
      setErrors(step1Errors)
      focusFirstError(step1Errors, STEP1_FIELDS)
      return
    }
    setErrors({})
    stepChanged.current = true
    setStep(2)
  }

  function goBack() {
    stepChanged.current = true
    setStep(1)
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (step === 1) {
      goNext()
      return
    }
    const found = validate()
    if (Object.keys(found).length > 0) {
      if (STEP1_FIELDS.some((key) => found[key])) setStep(1)
      setErrors(found)
      focusFirstError(found, [...STEP1_FIELDS, 'ownerName', 'phone', 'email', 'services', 'note', 'consent'])
      return
    }
    const parsed = parseDemoLocalLead(buildPayload())
    if (!parsed.success) return

    setIsLoading(true)
    setErrors({})
    const metaEventId = createMetaEventId(DEMO_LOCAL_MARKETING_SOURCE)
    try {
      const resp = await fetch(DEMO_LOCAL_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsed.data, ...buildMetaApiTrackingFields(metaEventId) }),
      })
      const data = (await resp.json()) as { error?: string; publicPath?: string | null }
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
      setSuccess({ phone: parseHondurasPhone(form.phone) ?? form.phone, publicPath: data.publicPath ?? null })
    } catch {
      setErrors({ submit: formCopy.networkError })
    } finally {
      setIsLoading(false)
    }
  }

  const serviceOptions = [
    { id: 'landing' as const, title: copy.services.landingTitle, body: copy.services.landingBody },
    ...(retail ? [] : [{ id: 'booking' as const, title: copy.services.bookingTitle, body: copy.services.bookingBody }]),
    { id: 'inventory' as const, title: copy.services.inventoryTitle, body: copy.services.inventoryBody },
    { id: 'accounting' as const, title: copy.services.accountingTitle, body: copy.services.accountingBody },
  ]

  return (
    <section
      id="solicitud"
      aria-labelledby="solicitud-title"
      className="scroll-mt-16 border-y border-wyc-line bg-wyc-night py-16 sm:py-24"
    >
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="lg:pt-4">
          <h2
            id="solicitud-title"
            className="font-display text-[36px] font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-[52px]"
          >
            {copy.title}
          </h2>
          <p className="mt-4 text-[17px] leading-relaxed text-white/75">{formCopy.lead}</p>
          <ul className="mt-6 space-y-3">
            {HOME_HERO_COPY.guarantees.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[17px] font-semibold text-white">
                <Check className="h-5 w-5 shrink-0 text-wyc-green" strokeWidth={3} aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-wyc-green/50 bg-wyc-slate p-5 shadow-[0_0_0_4px_rgba(22,163,74,0.08)] sm:p-8">
          {success ? (
            <div role="status" className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-400" strokeWidth={1.75} aria-hidden />
              <p className="mt-4 font-display text-2xl font-extrabold tracking-[-0.02em] text-white">
                {formCopy.success(success.phone)}
              </p>
              <p className="mt-3 text-[17px] text-white/75">{formCopy.successNoCharge}</p>
              {success.publicPath ? (
                <Link href={success.publicPath} className={cn(outlineButtonDark, 'mt-6')}>
                  {formCopy.successDraft}
                </Link>
              ) : null}
            </div>
          ) : (
            <form action={DEMO_LOCAL_API_PATH} method="post" onSubmit={onSubmit} noValidate>
              <ol className="mb-6 grid grid-cols-2 gap-2" aria-label="Pasos del formulario">
                {[formCopy.step1, formCopy.step2].map((label, index) => {
                  const current = step === index + 1
                  return (
                    <li key={label} aria-current={current ? 'step' : undefined}>
                      <span className={cn('block h-1.5 rounded-full', index < step ? 'bg-wyc-green' : 'bg-wyc-line')} />
                      <span className={cn('mt-2 block text-sm font-semibold', current ? 'text-white' : 'text-white/60')}>
                        {index + 1}. {label}
                      </span>
                    </li>
                  )
                })}
              </ol>
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-display text-xl font-extrabold tracking-[-0.01em] text-white focus:outline-none"
              >
                <span className="sr-only">{formCopy.stepOf(step)}: </span>
                {step === 1 ? formCopy.step1 : formCopy.step2}
              </h3>

              {step === 1 ? (
                <div className="mt-5 space-y-5">
                  <Field id="hf-rubro" label="Tipo de negocio" error={errors.rubro}>
                    <select
                      id="hf-rubro"
                      className={cn(inputClass, errors.rubro ? 'border-red-400' : 'border-wyc-line')}
                      value={form.rubro}
                      aria-invalid={Boolean(errors.rubro)}
                      aria-describedby={describedBy('hf-rubro', errors.rubro)}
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
                  </Field>
                  <Field id="hf-businessName" label="Nombre del negocio" error={errors.businessName}>
                    <input
                      id="hf-businessName"
                      className={cn(inputClass, errors.businessName ? 'border-red-400' : 'border-wyc-line')}
                      autoComplete="organization"
                      required
                      aria-invalid={Boolean(errors.businessName)}
                      aria-describedby={describedBy('hf-businessName', errors.businessName)}
                      value={form.businessName}
                      onChange={(e) => patch({ businessName: e.target.value })}
                    />
                  </Field>
                  <Field id="hf-city" label="Ciudad o colonia" error={errors.city}>
                    <input
                      id="hf-city"
                      className={cn(inputClass, errors.city ? 'border-red-400' : 'border-wyc-line')}
                      autoComplete="address-level2"
                      required
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={describedBy('hf-city', errors.city)}
                      value={form.city}
                      onChange={(e) => patch({ city: e.target.value })}
                    />
                  </Field>
                  <button type="submit" className={cn(primaryButton, 'w-full')}>
                    {formCopy.next}
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="hf-ownerName" label="Tu nombre" error={errors.ownerName}>
                      <input
                        id="hf-ownerName"
                        className={cn(inputClass, errors.ownerName ? 'border-red-400' : 'border-wyc-line')}
                        autoComplete="name"
                        required
                        aria-invalid={Boolean(errors.ownerName)}
                        aria-describedby={describedBy('hf-ownerName', errors.ownerName)}
                        value={form.ownerName}
                        onChange={(e) => patch({ ownerName: e.target.value })}
                      />
                    </Field>
                    <Field id="hf-phone" label={formCopy.whatsappLabel} hint={formCopy.whatsappHint} error={errors.phone}>
                      <input
                        id="hf-phone"
                        type="tel"
                        inputMode="tel"
                        className={cn(inputClass, errors.phone ? 'border-red-400' : 'border-wyc-line')}
                        autoComplete="tel-national"
                        required
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={describedBy('hf-phone', errors.phone, true)}
                        value={form.phone}
                        onChange={(e) => patch({ phone: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field id="hf-email" label="Correo (opcional)" hint={formCopy.emailHint} error={errors.email}>
                    <input
                      id="hf-email"
                      type="email"
                      inputMode="email"
                      className={cn(inputClass, errors.email ? 'border-red-400' : 'border-wyc-line')}
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={describedBy('hf-email', errors.email, true)}
                      value={form.email}
                      onChange={(e) => patch({ email: e.target.value })}
                    />
                  </Field>

                  <fieldset id="hf-services" tabIndex={-1} className="focus:outline-none">
                    <legend className="text-[15px] font-semibold text-white">{copy.services.legend}</legend>
                    <p className="mt-1 text-sm text-white/60">
                      {retail ? copy.services.hintRetail : copy.services.hint} {formCopy.mapsIncluded}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {serviceOptions.map((option) => {
                        const locked = retail && option.id === 'landing'
                        const checked = locked || form.services.includes(option.id)
                        return (
                          <label
                            key={option.id}
                            htmlFor={`hf-service-${option.id}`}
                            className={cn(
                              'flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors duration-150',
                              checked ? 'border-wyc-green/60 bg-wyc-green/10' : 'border-wyc-line hover:border-white/30'
                            )}
                          >
                            <input
                              id={`hf-service-${option.id}`}
                              type="checkbox"
                              className="mt-1 h-4 w-4 shrink-0 accent-wyc-green"
                              checked={checked}
                              disabled={locked}
                              onChange={() => toggleService(option.id)}
                            />
                            <span className="min-w-0">
                              <span className="block text-[15px] font-semibold text-white">{option.title}</span>
                              <span className="block text-sm font-medium text-wyc-amber-soft">
                                {WEBYCITAS_MODULE_PRICES[option.id]}
                              </span>
                              <span className="mt-1 block text-sm leading-relaxed text-white/60">{option.body}</span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-white/60">{copy.services.crmNote}</p>
                    {errors.services ? (
                      <p className="mt-2 text-sm font-medium text-red-300" role="alert">
                        {errors.services}
                      </p>
                    ) : null}
                  </fieldset>

                  <Field id="hf-note" label="Qué ofreces (opcional)" error={errors.note}>
                    <textarea
                      id="hf-note"
                      className={cn(inputClass, 'h-auto min-h-[96px] py-3', errors.note ? 'border-red-400' : 'border-wyc-line')}
                      placeholder={copy.notePlaceholder}
                      aria-invalid={Boolean(errors.note)}
                      aria-describedby={describedBy('hf-note', errors.note)}
                      value={form.note}
                      onChange={(e) => patch({ note: e.target.value })}
                    />
                  </Field>

                  <div>
                    <label className="flex items-start gap-3 text-[15px] leading-relaxed text-white/75">
                      <input
                        id="hf-consent"
                        type="checkbox"
                        className="mt-1 h-5 w-5 shrink-0 accent-wyc-green"
                        checked={form.consent}
                        aria-invalid={Boolean(errors.consent)}
                        aria-describedby={errors.consent ? 'hf-consent-error' : undefined}
                        onChange={(e) => patch({ consent: e.target.checked })}
                      />
                      <span>
                        {copy.consent}{' '}
                        <Link href={PRIVACY_PUBLIC_PATH} className={cn('rounded text-white underline underline-offset-2', focusRing)}>
                          {copy.privacy}
                        </Link>
                        {' · '}
                        <Link href={TERMS_PUBLIC_PATH} className={cn('rounded text-white underline underline-offset-2', focusRing)}>
                          {copy.terms}
                        </Link>
                      </span>
                    </label>
                    {errors.consent ? (
                      <p id="hf-consent-error" className="mt-1.5 text-sm font-medium text-red-300" role="alert">
                        {errors.consent}
                      </p>
                    ) : null}
                  </div>

                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="hf-website">Sitio web</label>
                    <input
                      id="hf-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
                    />
                  </div>

                  {errors.submit ? (
                    <p className="text-sm font-medium text-red-300" role="alert">
                      {errors.submit}
                    </p>
                  ) : null}

                  <div className="flex flex-col-reverse gap-3 sm:flex-row">
                    <button type="button" className={cn(outlineButtonDark, 'sm:w-auto')} onClick={goBack}>
                      {formCopy.back}
                    </button>
                    <button type="submit" disabled={isLoading} className={cn(primaryButton, 'flex-1 disabled:opacity-60')}>
                      {isLoading ? copy.submitting : copy.submit}
                    </button>
                  </div>
                  <p className="text-center text-sm leading-relaxed text-white/70">{formCopy.promise}</p>
                </div>
              )}
            </form>
          )}
        </div>
      </Container>
    </section>
  )
}
