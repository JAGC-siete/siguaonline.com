import { useEffect, useState } from 'react'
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
import {
  applicationToVendorDraft,
  claimReviewPath,
  type OperatorApplication,
} from '../../../../../lib/mercado/claims'
import { mercadoPresencePlanAdminLabel } from '../../../../../lib/mercado/inscription-schema'
import {
  MERCADO_APPLICATIONS_ADMIN_API_PATH,
  MERCADO_VENDORS_API_PATH,
  mercadoAdminEditPath,
  mercadoAdminListPath,
  mercadoApplicationsAdminPath,
} from '../../../../../lib/mercado/paths'
import type { CreateVendorPayload } from '../../../../../lib/mercado/schema'
import { formatDateTimeForHonduras } from '../../../../../lib/timezone'

/** Why this request cannot become a new listing, and where to go instead. */
function blockedReason(application: OperatorApplication | null) {
  if (!application) {
    return {
      message: 'No encontramos esa solicitud.',
      href: mercadoApplicationsAdminPath(),
      action: 'Volver a solicitudes',
    }
  }
  if (application.vendor_id) {
    return {
      message: 'Esa solicitud ya tiene ficha.',
      href: mercadoAdminEditPath(application.vendor_id),
      action: 'Ver la ficha',
    }
  }
  if (application.claim_vendor_id) {
    return {
      message:
        'Esta solicitud reclama una ficha que ya existe. Si creas otra, el negocio saldría repetido.',
      href: claimReviewPath(application.claim_vendor_id, application.id),
      action: 'Revisar y aprobar el reclamo',
    }
  }
  return null
}

function RequestSummary({
  application,
  values,
  copy,
}: {
  application: OperatorApplication
  values: VendorFormValues
  copy: (patch: Partial<VendorFormValues>) => void
}) {
  return (
    <div className="space-y-1 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-gray-200">
      <p>
        La envió {application.merchant_name} · {formatDateTimeForHonduras(application.created_at)}
        <br />
        Plan {mercadoPresencePlanAdminLabel(application.presence_plan)}
      </p>
      <p className="text-xs text-white/60">
        Copiamos lo que escribió tal cual. Revísalo y completa lo que falte con lo que el negocio te
        confirme.
      </p>
      <ApplicationPhotos application={application} photos={values.photos} onUse={(photos) => copy({ photos })} />
      {application.presence_plan === 'featured_vip' ? (
        <p className="text-xs text-amber-200">
          Pidió Destacado. No se activa solo: márcalo abajo cuando hayan coordinado el pago.
        </p>
      ) : null}
    </div>
  )
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const auth = await requireSuperAdminPage(ctx)
  if (!auth.ok) return { redirect: auth.redirect }
  return { props: { operatorEmail: auth.email ?? '' } }
}

export default function MercadoFichaNuevaPage({ operatorEmail }: { operatorEmail: string }) {
  const router = useRouter()
  const fromId = typeof router.query.from === 'string' ? router.query.from : ''
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(fromId))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [application, setApplication] = useState<OperatorApplication | null>(null)

  useEffect(() => {
    if (!fromId) return
    void (async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const res = await opsFetch(MERCADO_APPLICATIONS_ADMIN_API_PATH, { credentials: 'include' })
        const body = (await res.json().catch(() => ({}))) as {
          applications?: OperatorApplication[]
          error?: string
        }
        if (!res.ok) throw new Error(body.error || 'No se pudo cargar la solicitud')
        setApplication(body.applications?.find((row) => row.id === fromId) ?? null)
      } catch (err: unknown) {
        setLoadError(err instanceof Error ? err.message : 'No se pudo cargar la solicitud')
      } finally {
        setLoading(false)
      }
    })()
  }, [fromId])

  const blocked = fromId ? blockedReason(application) : null
  const draft: Partial<VendorFormValues> | undefined = application
    ? { ...applicationToVendorDraft(application), isUnclaimed: false }
    : undefined

  async function onValid(payload: CreateVendorPayload) {
    setBusy(true)
    setSaveError(null)
    try {
      // '' and not undefined: the API fills what is missing from the application.
      const body = application
        ? {
            ...payload,
            applicationId: application.id,
            whatsapp: payload.whatsapp ?? '',
            address: payload.address ?? '',
            hoursNote: payload.hoursNote ?? '',
          }
        : payload

      const res = await opsFetch(MERCADO_VENDORS_API_PATH, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(json.error || 'No se pudo guardar')
      void router.push(mercadoAdminListPath())
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setBusy(false)
    }
  }

  return (
    <MercadoAdminShell operatorEmail={operatorEmail}>
      <Head>
        <title>Nueva ficha mercado | Mercado Digital</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
        <Link
          href={fromId ? mercadoApplicationsAdminPath() : mercadoAdminListPath()}
          className="text-sm text-amber-200 underline"
        >
          {fromId ? 'Volver a solicitudes' : 'Volver al listado'}
        </Link>
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-lg text-white">
              {fromId ? 'Crear ficha desde solicitud' : 'Alta de ficha'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <p className="text-sm text-gray-300">Cargando solicitud…</p> : null}
            {loadError ? (
              <p role="alert" className="text-sm text-red-400">
                {loadError}
              </p>
            ) : null}
            {!loading && !loadError && blocked ? (
              <div role="alert" className="space-y-3">
                <p className="text-sm text-amber-200">{blocked.message}</p>
                <Button variant="outline" asChild>
                  <Link href={blocked.href}>{blocked.action}</Link>
                </Button>
              </div>
            ) : null}
            {!loading && !loadError && !blocked ? (
              <VendorForm
                key={application?.id ?? 'blank'}
                initialValues={draft}
                submitLabel={application ? 'Publicar ficha y aprobar solicitud' : 'Crear ficha'}
                busy={busy}
                submitError={saveError}
                renderReview={
                  application
                    ? (values, copy) => (
                        <RequestSummary application={application} values={values} copy={copy} />
                      )
                    : undefined
                }
                onValid={onValid}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </MercadoAdminShell>
  )
}
