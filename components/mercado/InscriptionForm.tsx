/**
 * Formulario público: solicitud de registro de negocio o reclamo de una ficha (prop claim).
 * Validación Zod compartida con el endpoint. Sin cuenta, sin cobro en línea, sin publicación automática.
 */

import Link from 'next/link'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { VENDOR_CATEGORIES, VENDOR_CATEGORY_LABEL } from '../../lib/mercado/categories'
import { MERCADO_SEO } from '../../lib/mercado/home'
import { MERCADO_INSCRIPTION_API_PATH, mercadoHomePath } from '../../lib/mercado/paths'
import {
  MERCADO_CLAIM_AUTHORIZATION_TEXT,
  MERCADO_INSCRIPTION_AUTHORIZATION_TEXT,
  MERCADO_PRESENCE_PLAN_COPY,
  MERCADO_PRESENCE_PLANS,
  mercadoInscriptionFieldErrors,
  mercadoInscriptionHelpHref,
  parseMercadoInscription,
  type MercadoInscription,
  type MercadoPresencePlan,
} from '../../lib/mercado/inscription-schema'
import { toBase64 } from '../../lib/mercado/shrink-photo'
import InscriptionPhotos, { type PickedPhoto } from './InscriptionPhotos'
import PlanComparison from './PlanComparison'
import { useMercadoSitePublic } from './useMercadoSitePublic'
import styles from './mercado.module.css'

const fieldClass =
  'mt-1 w-full rounded-lg border border-[color:var(--mercado-line)] bg-white px-3 py-3 text-stone-900 shadow-none outline-none ring-0 placeholder:text-stone-500 scroll-mt-32 focus:border-amber-700 focus:ring-2 focus:ring-amber-200'

const VISIBLE_FIELDS = [
  'businessName',
  'stallNumber',
  'merchantName',
  'whatsapp',
  'category',
  'description',
  'hoursNote',
  'photos',
  'presencePlan',
  'authorized',
] as const

const SEND_FAILED_MESSAGE =
  'No pudimos enviar tu solicitud. Intenta de nuevo en unos minutos o escríbenos por WhatsApp.'

interface InscriptionFormProps {
  /** Listing the visitor says is theirs. null = a business that is not in the directory yet. */
  claim: { slug: string; name: string } | null
}

export default function InscriptionForm({ claim }: InscriptionFormProps) {
  const formId = useId()
  const { supportWhatsapp } = useMercadoSitePublic()
  const formRef = useRef<HTMLFormElement>(null)
  const submitErrorRef = useRef<HTMLDivElement>(null)
  const sentHeadingRef = useRef<HTMLHeadingElement>(null)
  const [businessName, setBusinessName] = useState(claim?.name ?? '')
  const [stallNumber, setStallNumber] = useState('')
  const [merchantName, setMerchantName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [hoursNote, setHoursNote] = useState('')
  const [photos, setPhotos] = useState<PickedPhoto[]>([])
  const [preparingPhotos, setPreparingPhotos] = useState(false)
  const [photosSaved, setPhotosSaved] = useState(0)
  const [presencePlan, setPresencePlan] = useState<MercadoPresencePlan>('basic')
  const [authorized, setAuthorized] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<MercadoInscription | null>(null)

  // On a slow phone people start before React is ready. Keep what they already filled in, and only
  // then allow sending: a native submit would drop the request and put their phone in the URL.
  useEffect(() => {
    if (!formRef.current) return
    const typed = new FormData(formRef.current)
    setBusinessName(String(typed.get('businessName') ?? ''))
    setStallNumber(String(typed.get('stallNumber') ?? ''))
    setMerchantName(String(typed.get('merchantName') ?? ''))
    setWhatsapp(String(typed.get('whatsapp') ?? ''))
    setCategory(String(typed.get('category') ?? ''))
    setDescription(String(typed.get('description') ?? ''))
    setHoursNote(String(typed.get('hoursNote') ?? ''))
    setPresencePlan(typed.get('presencePlan') === 'featured_vip' ? 'featured_vip' : 'basic')
    setAuthorized(typed.has('authorized'))
    setReady(true)
  }, [])

  // errors only changes on submit, so typing never moves the focus.
  useEffect(() => {
    const firstInvalid = Array.from(formRef.current?.elements ?? []).find(
      (element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
        (element instanceof HTMLInputElement ||
          element instanceof HTMLSelectElement ||
          element instanceof HTMLTextAreaElement) &&
        Boolean(errors[element.name])
    )
    if (firstInvalid) firstInvalid.focus()
    else if (errors.submit) submitErrorRef.current?.focus()
  }, [errors])

  useEffect(() => {
    if (sent) sentHeadingRef.current?.focus()
  }, [sent])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending || preparingPhotos) return

    const payload = {
      stallNumber,
      merchantName,
      businessName,
      whatsapp,
      category,
      description,
      hoursNote,
      photos: await Promise.all(photos.map((photo) => toBase64(photo.blob))),
      presencePlan,
      authorized,
      claimSlug: claim?.slug,
      website: honeypot,
    }

    const parsed = parseMercadoInscription(payload)
    if (!parsed.success) {
      setErrors(mercadoInscriptionFieldErrors(parsed.error))
      return
    }

    setErrors({})
    setSending(true)
    try {
      const res = await fetch(MERCADO_INSCRIPTION_API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string
          fields?: Record<string, string>
        }
        const fields = body.fields
        setErrors(
          fields && VISIBLE_FIELDS.some((name) => fields[name])
            ? fields
            : { submit: body.error || SEND_FAILED_MESSAGE }
        )
        return
      }
      const saved = (await res.json().catch(() => ({}))) as { photosSaved?: number }
      setPhotosSaved(saved.photosSaved ?? parsed.data.photos.length)
      setSent(parsed.data)
    } catch {
      setErrors({
        submit: 'No pudimos enviar tu solicitud. Revisa tu conexión a internet e intenta de nuevo.',
      })
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    const wrongNumberHref = mercadoInscriptionHelpHref(
      `Hola, envié una solicitud para ${sent.businessName} en ${MERCADO_SEO.domain} y necesito corregir mi número de WhatsApp.`,
      supportWhatsapp
    )
    const missingPhotos = sent.photos.length - photosSaved
    return (
      <div className={styles.inscriptionSuccess}>
        <h2 ref={sentHeadingRef} tabIndex={-1} className="scroll-mt-32 outline-none">
          Recibimos tu solicitud
        </h2>
        <p>Esto es lo que sigue:</p>
        <ol className="mt-3 list-decimal space-y-3 pl-5 leading-relaxed text-stone-800">
          <li>Una persona revisa tu solicitud.</li>
          <li>
            Te escribimos por WhatsApp al <strong className="break-words">{sent.whatsapp}</strong>{' '}
            cuando la revisemos.{' '}
            {sent.presencePlan === 'featured_vip'
              ? 'En esa misma conversación coordinamos el pago del Destacado (L. 1,500 al año). Todavía no se te ha cobrado nada. '
              : ''}
            ¿El número está mal?{' '}
            <a
              href={wrongNumberHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-900 underline"
            >
              Avísanos por WhatsApp
            </a>
            .
          </li>
          <li>
            {claim
              ? `Si todo está en orden, actualizamos la página de ${claim.name} con tus datos.`
              : `Si todo está en orden, publicamos la página de ${sent.businessName} en el directorio.`}
          </li>
        </ol>
        {missingPhotos > 0 && (
          <p>
            {missingPhotos === 1 ? 'Una foto no se guardó.' : `${missingPhotos} fotos no se guardaron.`}{' '}
            Tu solicitud sí llegó: cuando te escribamos, mándanoslas por WhatsApp.
          </p>
        )}
        <Link href={mercadoHomePath()} className={`${styles.ctaSolid} mt-6`}>
          Volver al directorio
        </Link>
      </div>
    )
  }

  const stallHintId = `${formId}-stall-hint`
  const stallErrorId = `${formId}-stall-error`
  const merchantErrorId = `${formId}-merchant-error`
  const businessErrorId = `${formId}-business-error`
  const whatsappHintId = `${formId}-whatsapp-hint`
  const whatsappErrorId = `${formId}-whatsapp-error`
  const categoryErrorId = `${formId}-category-error`
  const descriptionHintId = `${formId}-description-hint`
  const descriptionErrorId = `${formId}-description-error`
  const hoursHintId = `${formId}-hours-hint`
  const hoursErrorId = `${formId}-hours-error`
  const planErrorId = `${formId}-plan-error`
  const authorizedErrorId = `${formId}-authorized-error`

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className={styles.inscriptionForm}>
      <section className={styles.inscriptionSection} aria-labelledby={`${formId}-datos`}>
        <h2 id={`${formId}-datos`}>1. Datos del negocio</h2>

        <div>
          <label htmlFor={`${formId}-business`} className={styles.inscriptionLabel}>
            Nombre del negocio
          </label>
          <input
            id={`${formId}-business`}
            name="businessName"
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            placeholder="Nombre que verán tus clientes"
            autoComplete="organization"
            className={fieldClass}
            aria-invalid={Boolean(errors.businessName)}
            aria-describedby={errors.businessName ? businessErrorId : undefined}
            required
          />
          {errors.businessName && (
            <p id={businessErrorId} role="alert" className={styles.inscriptionError}>
              {errors.businessName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${formId}-stall`} className={styles.inscriptionLabel}>
            Dirección o ubicación
          </label>
          <p id={stallHintId} className={styles.inscriptionHint}>
            En la ciudad: Barrio El Centro, frente al parque. En el mercado: Pasillo 1, local 8.
          </p>
          <input
            id={`${formId}-stall`}
            name="stallNumber"
            value={stallNumber}
            onChange={(event) => setStallNumber(event.target.value)}
            autoComplete="off"
            className={fieldClass}
            aria-invalid={Boolean(errors.stallNumber)}
            aria-describedby={errors.stallNumber ? `${stallErrorId} ${stallHintId}` : stallHintId}
            required
          />
          {errors.stallNumber && (
            <p id={stallErrorId} role="alert" className={styles.inscriptionError}>
              {errors.stallNumber}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${formId}-merchant`} className={styles.inscriptionLabel}>
            Nombre del propietario
          </label>
          <input
            id={`${formId}-merchant`}
            name="merchantName"
            value={merchantName}
            onChange={(event) => setMerchantName(event.target.value)}
            placeholder="Quién es dueño del negocio"
            autoComplete="name"
            className={fieldClass}
            aria-invalid={Boolean(errors.merchantName)}
            aria-describedby={errors.merchantName ? merchantErrorId : undefined}
            required
          />
          {errors.merchantName && (
            <p id={merchantErrorId} role="alert" className={styles.inscriptionError}>
              {errors.merchantName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${formId}-whatsapp`} className={styles.inscriptionLabel}>
            Número de WhatsApp
          </label>
          <p id={whatsappHintId} className={styles.inscriptionHint}>
            Aquí te escribimos sobre tu solicitud.
          </p>
          <input
            id={`${formId}-whatsapp`}
            name="whatsapp"
            type="tel"
            inputMode="tel"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            placeholder="Ej. 9999-0000"
            autoComplete="tel"
            className={fieldClass}
            aria-invalid={Boolean(errors.whatsapp)}
            aria-describedby={
              errors.whatsapp ? `${whatsappErrorId} ${whatsappHintId}` : whatsappHintId
            }
            required
          />
          {errors.whatsapp && (
            <p id={whatsappErrorId} role="alert" className={styles.inscriptionError}>
              {errors.whatsapp}
            </p>
          )}
        </div>
      </section>

      <section className={styles.inscriptionSection} aria-labelledby={`${formId}-ficha`}>
        <h2 id={`${formId}-ficha`}>2. Lo que verán tus clientes</h2>

        {!claim && (
          <div>
            <label htmlFor={`${formId}-category`} className={styles.inscriptionLabel}>
              Categoría
            </label>
            <select
              id={`${formId}-category`}
              name="category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className={fieldClass}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? categoryErrorId : undefined}
              required
            >
              <option value="">Elige una categoría</option>
              {VENDOR_CATEGORIES.map((key) => (
                <option key={key} value={key}>
                  {VENDOR_CATEGORY_LABEL[key]}
                </option>
              ))}
            </select>
            {errors.category && (
              <p id={categoryErrorId} role="alert" className={styles.inscriptionError}>
                {errors.category}
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor={`${formId}-description`} className={styles.inscriptionLabel}>
            {claim ? 'Descripción nueva (opcional)' : '¿Qué ofrece tu negocio?'}
          </label>
          <p id={descriptionHintId} className={styles.inscriptionHint}>
            {claim
              ? 'Escríbela solo si quieres cambiar la que ya tiene tu página.'
              : 'En una o dos frases. Ejemplo: Baleadas, desayunos y almuerzos caseros, para comer aquí o llevar.'}
          </p>
          <textarea
            id={`${formId}-description`}
            name="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={500}
            className={fieldClass}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? `${descriptionErrorId} ${descriptionHintId}` : descriptionHintId
            }
            required={!claim}
          />
          {errors.description && (
            <p id={descriptionErrorId} role="alert" className={styles.inscriptionError}>
              {errors.description}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${formId}-hours`} className={styles.inscriptionLabel}>
            Horario (opcional)
          </label>
          <p id={hoursHintId} className={styles.inscriptionHint}>
            Ejemplo: Lun–Vie 8:00–17:00, Sáb 8:00–12:00
          </p>
          <input
            id={`${formId}-hours`}
            name="hoursNote"
            value={hoursNote}
            onChange={(event) => setHoursNote(event.target.value)}
            autoComplete="off"
            className={fieldClass}
            aria-invalid={Boolean(errors.hoursNote)}
            aria-describedby={errors.hoursNote ? `${hoursErrorId} ${hoursHintId}` : hoursHintId}
          />
          {errors.hoursNote && (
            <p id={hoursErrorId} role="alert" className={styles.inscriptionError}>
              {errors.hoursNote}
            </p>
          )}
        </div>

        <InscriptionPhotos
          photos={photos}
          onChange={setPhotos}
          onBusyChange={setPreparingPhotos}
          serverError={errors.photos}
        />
      </section>

      <fieldset className={styles.inscriptionSection} aria-describedby={errors.presencePlan ? planErrorId : undefined}>
        <legend id={`${formId}-plan`}>3. Plan</legend>
        <PlanComparison />
        <div className={styles.planGrid} role="radiogroup" aria-labelledby={`${formId}-plan`} aria-required="true">
          {MERCADO_PRESENCE_PLANS.map((plan) => {
            const copy = MERCADO_PRESENCE_PLAN_COPY[plan]
            const selected = presencePlan === plan
            const inputId = `${formId}-plan-${plan}`
            return (
              <label
                key={plan}
                htmlFor={inputId}
                className={`${styles.planCard} ${selected ? styles.planCardSelected : ''}`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="presencePlan"
                  value={plan}
                  checked={selected}
                  onChange={() => setPresencePlan(plan)}
                  required
                />
                <span className={styles.planCardBody}>
                  <span className={styles.planCardTitle}>{copy.title}</span>
                  <span className={styles.planCardPrice}>{copy.price}</span>
                </span>
              </label>
            )
          })}
        </div>
        {errors.presencePlan && (
          <p id={planErrorId} role="alert" className={styles.inscriptionError}>
            {errors.presencePlan}
          </p>
        )}
      </fieldset>

      <section className={styles.inscriptionSection} aria-labelledby={`${formId}-auth`}>
        <h2 id={`${formId}-auth`}>4. Autorización</h2>
        <label className={styles.inscriptionCheck} htmlFor={`${formId}-authorized`}>
          <input
            id={`${formId}-authorized`}
            name="authorized"
            type="checkbox"
            checked={authorized}
            onChange={(event) => setAuthorized(event.target.checked)}
            required
            aria-invalid={Boolean(errors.authorized)}
            aria-describedby={errors.authorized ? authorizedErrorId : undefined}
          />
          <span>
            {claim ? MERCADO_CLAIM_AUTHORIZATION_TEXT : MERCADO_INSCRIPTION_AUTHORIZATION_TEXT}
          </span>
        </label>
        {errors.authorized && (
          <p id={authorizedErrorId} role="alert" className={styles.inscriptionError}>
            {errors.authorized}
          </p>
        )}
      </section>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="inscription-website">Sitio web</label>
        <input
          id="inscription-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </div>

      {errors.submit && (
        <div ref={submitErrorRef} tabIndex={-1} role="alert" className="scroll-mt-32 outline-none">
          <p className={styles.inscriptionError}>{errors.submit}</p>
          <a
            href={mercadoInscriptionHelpHref(
              `Hola, no pude enviar mi solicitud para ${businessName.trim() || 'mi negocio'} en ${MERCADO_SEO.domain}.`,
              supportWhatsapp
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-amber-900 underline"
          >
            Escríbenos por WhatsApp
          </a>
        </div>
      )}

      <button type="submit" disabled={!ready || sending || preparingPhotos} className={styles.inscriptionSubmit}>
        {sending
          ? photos.length > 0
            ? 'Enviando con tus fotos…'
            : 'Enviando…'
          : preparingPhotos
            ? 'Preparando tus fotos…'
            : 'Enviar solicitud'}
      </button>
    </form>
  )
}
