import { useCallback, useEffect, useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import type { GetServerSideProps } from 'next'
import MercadoAdminShell from '../../../../../components/mercado/MercadoAdminShell'
import ApplicationPhotos from '../../../../../components/mercado/ApplicationPhotos'
import VendorForm, { type VendorFormValues } from '../../../../../components/mercado/VendorForm'
import { Button } from '../../../../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../../../../components/ui/card'
import { opsFetch } from '../../../../../lib/auth/client-session'
import { requireSuperAdminPage } from '../../../../../lib/mercado/page-auth'
import { isVendorCategory } from '../../../../../lib/mercado/categories'
import {
  CLAIM_REFUSAL_MESSAGE,
  CLAIM_REVIEW_QUERY,
  claimRefusal,
  listedDataSources,
  vendorUpdateBody,
  type OperatorApplication,
} from '../../../../../lib/mercado/claims'
import { mercadoPresencePlanAdminLabel } from '../../../../../lib/mercado/inscription-schema'
import { parseGallery } from '../../../../../lib/mercado/photos'
import { vendorLocationLine } from '../../../../../lib/mercado/location'
import {
  MERCADO_APPLICATIONS_ADMIN_API_PATH,
  MERCADO_SITE_DRAFT_API_PATH,
  MERCADO_VENDORS_API_PATH,
  MERCADO_VENDORS_INVITE_API_PATH,
  mercadoAdminEditPath,
  mercadoAdminListPath,
  mercadoApplicationsAdminPath,
} from '../../../../../lib/mercado/paths'
import { type CreateVendorPayload, type VendorPaymentMethod, type VendorStatus } from '../../../../../lib/mercado/schema'
import { toDateInputValue } from '../../../../../lib/mercado/vip'
import { siteDraftPatch } from '../../../../../lib/mercado/site-listing'
import type { SiteForListing } from '../../../../../lib/mercado/site-listing-db'
import type { VendorRow } from '../../../../../lib/mercado/vendors-db'
import { formatDateTimeForHonduras } from '../../../../../lib/timezone'

function rowToFormValues(row: VendorRow): VendorFormValues {
  const products = [...(row.products ?? []), '', '', '', '', ''].slice(0, 5)
  const methods = (row.payment_methods ?? []).filter(Boolean) as VendorPaymentMethod[]
  return {
    name: row.name,
    slug: row.slug,
    category: isVendorCategory(row.category) ? row.category : '',
    description: row.description,
    whatsapp: row.whatsapp ?? '',
    phone: row.phone ?? '',
    contactEmail: row.contact_email || '',
    logoUrl: row.logo_url || '',
    photos: parseGallery(row.gallery),
    stallLocation: row.stall_location || '',
    address: row.address ?? '',
    latitude: row.latitude === null ? '' : String(row.latitude),
    longitude: row.longitude === null ? '' : String(row.longitude),
    hoursNote: row.hours_note || '',
    products,
    paymentMethods: methods,
    status: row.status as VendorStatus,
    featured: Boolean(row.featured),
    isUnclaimed: row.is_unclaimed,
    vipExpiresAt: toDateInputValue(row.vip_expires_at),
    vipNotes: row.vip_notes || '',
  }
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await opsFetch(path, { credentials: 'include' })
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(body.error || 'No se pudo cargar')
  return body
}

function ClaimReviewRow({
  label,
  sent,
  today,
  current,
  onCopy,
}: {
  label: string
  sent: string
  today: string
  /** Value in the form right now; only for data the listing can store. */
  current?: string
  onCopy?: () => void
}) {
  return (
    <div className="border-t border-white/10 py-3">
      <p className="text-xs font-medium text-white/60">{label}</p>
      <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_1fr_9.5rem] sm:items-center">
        <p className="break-words text-sm text-white">
          <span className="text-xs text-white/60">Envió: </span>
          {sent}
        </p>
        <p className="break-words text-sm text-gray-200">
          <span className="text-xs text-white/60">Ficha hoy: </span>
          {today}
        </p>
        {onCopy ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={`Usar este dato: ${label}`}
            disabled={current === sent}
            onClick={onCopy}
          >
            {current === sent ? 'Ya en el formulario' : 'Usar este dato'}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

/** A listing made from a Webycitas page: link to it, and copy its data again when it changes. */
function SiteRefresh({
  siteId,
  websiteUrl,
  copy,
}: {
  siteId: string
  websiteUrl: string | null
  copy: (patch: Partial<VendorFormValues>) => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function refresh() {
    setBusy(true)
    setMessage(null)
    try {
      const source = await fetchJson<SiteForListing>(
        `${MERCADO_SITE_DRAFT_API_PATH}?siteId=${encodeURIComponent(siteId)}`
      )
      const patch = siteDraftPatch(source.draft)
      copy(patch)
      setMessage(
        Object.keys(patch).length > 0
          ? 'Copiamos los datos de su página. Revísalos y guarda para publicarlos.'
          : 'Su página no tiene datos que podamos copiar.'
      )
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : 'No se pudo leer su página.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-gray-200">
      <p>
        Esta ficha viene de su página de Webycitas
        {websiteUrl ? (
          <>
            {': '}
            <a href={websiteUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">
              {websiteUrl.replace(/^https:\/\//, '').replace(/\/$/, '')}
            </a>
          </>
        ) : null}
        .
      </p>
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void refresh()}>
        {busy ? 'Leyendo su página…' : 'Traer datos de su página'}
      </Button>
      {message ? (
        <p role="status" className="text-xs text-white/60">
          {message}
        </p>
      ) : null}
    </div>
  )
}

function ClaimReview({
  application,
  vendor,
  values,
  copy,
}: {
  application: OperatorApplication
  vendor: VendorRow
  values: VendorFormValues
  copy: (patch: Partial<VendorFormValues>) => void
}) {
  // The public page of a market stall shows the stall, never the address.
  const locationField = values.stallLocation.trim() ? 'stallLocation' : 'address'
  const location = vendorLocationLine({ address: vendor.address, stallLocation: vendor.stall_location })
  return (
    <section
      aria-labelledby="claim-review-title"
      className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-4"
    >
      <h2 id="claim-review-title" className="text-sm font-semibold text-white">
        Lo que envió quien reclama la ficha
      </h2>
      <p className="mb-3 mt-1 text-xs text-white/70">
        Enviado: {formatDateTimeForHonduras(application.created_at)}
        <br />
        Copia lo que aplique y revísalo en el formulario: nada cambia hasta que guardes.
      </p>
      <ClaimReviewRow
        label="Nombre del negocio"
        sent={application.business_name}
        today={vendor.name}
        current={values.name}
        onCopy={() => copy({ name: application.business_name })}
      />
      <ClaimReviewRow
        label="Dueño"
        sent={application.merchant_name}
        today="no guarda el nombre del dueño"
      />
      <ClaimReviewRow
        label="WhatsApp"
        sent={application.whatsapp}
        today={vendor.whatsapp ?? 'sin WhatsApp'}
        current={values.whatsapp}
        onCopy={() => copy({ whatsapp: application.whatsapp })}
      />
      <ClaimReviewRow
        label="Dirección o ubicación"
        sent={application.stall_number}
        today={location ?? 'sin dirección'}
        current={values[locationField]}
        onCopy={() => copy({ [locationField]: application.stall_number })}
      />
      {application.description ? (
        <ClaimReviewRow
          label="Descripción"
          sent={application.description}
          today={vendor.description}
          current={values.description}
          onCopy={() => copy({ description: application.description ?? '' })}
        />
      ) : null}
      {application.hours_note ? (
        <ClaimReviewRow
          label="Horario"
          sent={application.hours_note}
          today={vendor.hours_note ?? 'sin horario'}
          current={values.hoursNote}
          onCopy={() => copy({ hoursNote: application.hours_note ?? '' })}
        />
      ) : null}
      <ApplicationPhotos application={application} photos={values.photos} onUse={(photos) => copy({ photos })} />
      <ClaimReviewRow
        label="Plan"
        sent={mercadoPresencePlanAdminLabel(application.presence_plan)}
        today={vendor.featured ? 'Destacado' : 'Básico'}
      />
      {application.presence_plan === 'featured_vip' && !vendor.featured ? (
        <p className="text-xs text-amber-200">
          Pidió Destacado. No se activa solo: márcalo abajo cuando hayan coordinado el pago.
        </p>
      ) : null}
    </section>
  )
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const auth = await requireSuperAdminPage(ctx)
  if (!auth.ok) return { redirect: auth.redirect }
  return { props: { operatorEmail: auth.email ?? '' } }
}

export default function MercadoFichaEditPage({ operatorEmail }: { operatorEmail: string }) {
  const router = useRouter()
  const id = typeof router.query.id === 'string' ? router.query.id : ''
  const claimId =
    typeof router.query[CLAIM_REVIEW_QUERY] === 'string' ? router.query[CLAIM_REVIEW_QUERY] : ''
  const [busy, setBusy] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [inviteMsg, setInviteMsg] = useState<string | null>(null)
  const [vendor, setVendor] = useState<VendorRow | null>(null)
  const [claim, setClaim] = useState<OperatorApplication | null>(null)
  const [claimProblem, setClaimProblem] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    setSaveError(null)
    try {
      const [{ vendors }, { applications }] = await Promise.all([
        fetchJson<{ vendors?: VendorRow[] }>(MERCADO_VENDORS_API_PATH),
        claimId
          ? fetchJson<{ applications?: OperatorApplication[] }>(MERCADO_APPLICATIONS_ADMIN_API_PATH)
          : { applications: [] },
      ])
      const found = vendors?.find((row) => row.id === id)
      if (!found) throw new Error('Ficha no encontrada')
      const application = applications?.find((row) => row.id === claimId) ?? null
      const refusal = claimId
        ? claimRefusal(
            application,
            found,
            Boolean(applications?.some((row) => row.vendor_id === found.id))
          )
        : null
      setVendor(found)
      setClaim(refusal ? null : application)
      setClaimProblem(refusal ? CLAIM_REFUSAL_MESSAGE[refusal] : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error')
      setVendor(null)
    } finally {
      setLoading(false)
    }
  }, [id, claimId])

  useEffect(() => {
    void load()
  }, [load])

  async function onValid(payload: CreateVendorPayload) {
    if (!vendor) return
    const losesAccess = payload.isUnclaimed && !vendor.is_unclaimed && !claim && vendor.contact_email
    if (
      losesAccess &&
      !window.confirm(
        `¿Quitar la confirmación del dueño de «${vendor.name}»? El correo ${vendor.contact_email} se borra de la ficha y ya no podrá entrar con ella.`
      )
    ) {
      return
    }
    setBusy(true)
    setSaveError(null)
    try {
      const res = await opsFetch(MERCADO_VENDORS_API_PATH, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: vendor.id,
          ...vendorUpdateBody(payload, vendor.is_unclaimed),
          ...(claim ? { claimApplicationId: claim.id } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'No se pudo guardar')
      void router.push(claim ? mercadoApplicationsAdminPath() : mercadoAdminListPath())
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setBusy(false)
    }
  }

  async function inviteLocatario() {
    if (!id) return
    setInviting(true)
    setInviteMsg(null)
    setError(null)
    try {
      const res = await opsFetch(MERCADO_VENDORS_INVITE_API_PATH, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorId: id }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) throw new Error(json.error || 'No se pudo invitar')
      setInviteMsg(json.message || 'Invitación enviada.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo invitar')
    } finally {
      setInviting(false)
    }
  }

  const linked = Boolean(vendor?.auth_user_id)
  const sources = listedDataSources(vendor?.data_sources)

  return (
    <MercadoAdminShell operatorEmail={operatorEmail}>
      <Head>
        <title>Editar ficha mercado | Sigua Online</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
        <Link
          href={claimId ? mercadoApplicationsAdminPath() : mercadoAdminListPath()}
          className="text-sm text-amber-200 underline"
        >
          {claimId ? 'Volver a solicitudes' : 'Volver al listado'}
        </Link>
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-lg text-white">
              {claimId ? `Revisar reclamo${vendor ? ` de ${vendor.name}` : ''}` : 'Editar ficha'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <p className="text-sm text-gray-300">Cargando…</p> : null}
            {error ? <p className="mb-4 text-sm text-red-400">{error}</p> : null}
            {inviteMsg ? <p className="mb-4 text-sm text-emerald-400">{inviteMsg}</p> : null}
            {!loading && vendor && claimProblem ? (
              <div role="alert" className="space-y-3">
                <p className="text-sm text-amber-200">{claimProblem}</p>
                <Button variant="outline" asChild>
                  <Link href={mercadoAdminEditPath(vendor.id)}>Editar la ficha sin aprobar</Link>
                </Button>
              </div>
            ) : null}
            {!loading && vendor && !claimProblem ? (
              <>
                {claim ? null : (
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={inviting || !vendor.contact_email || linked}
                      onClick={() => void inviteLocatario()}
                    >
                      {linked
                        ? 'Locatario ya vinculado'
                        : inviting
                          ? 'Enviando invitación…'
                          : 'Invitar locatario'}
                    </Button>
                    {!vendor.contact_email ? (
                      <p className="text-xs text-white/60">
                        Guarda un correo de login para poder invitar.
                      </p>
                    ) : null}
                  </div>
                )}
                <VendorForm
                  key={`${vendor.id}-${claimId}`}
                  initialValues={rowToFormValues(vendor)}
                  submitLabel={claim ? 'Guardar y aprobar reclamo' : 'Guardar cambios'}
                  busy={busy}
                  submitError={saveError}
                  approvingClaim={Boolean(claim)}
                  renderReview={
                    claim
                      ? (values, copy) => (
                          <ClaimReview application={claim} vendor={vendor} values={values} copy={copy} />
                        )
                      : vendor.site_id
                        ? (_values, copy) => (
                            <SiteRefresh siteId={vendor.site_id!} websiteUrl={vendor.website_url ?? null} copy={copy} />
                          )
                        : undefined
                  }
                  onValid={onValid}
                />
              </>
            ) : null}
          </CardContent>
        </Card>
        {!loading && vendor && sources.length > 0 ? (
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="text-lg text-white">De dónde salieron los datos</CardTitle>
              <p className="text-xs text-white/60">
                Solo lo ves tú. Es lo que se revisó al crear la ficha; no cambia al editarla.
              </p>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-white/10 text-sm">
                {sources.map((source, index) => (
                  <li key={index} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                    <span className="w-40 text-gray-200">{source.field}</span>
                    {source.url ? (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-amber-200 underline-offset-2 hover:underline"
                      >
                        {new URL(source.url).hostname}
                      </a>
                    ) : (
                      <span className="text-white/60">Sin enlace</span>
                    )}
                    {source.checkedOn ? (
                      <span className="text-xs text-white/60">Revisado el {source.checkedOn}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </MercadoAdminShell>
  )
}
