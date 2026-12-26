import { useCallback, useEffect, useMemo, useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import MercadoAdminShell from '../../../../components/mercado/MercadoAdminShell'
import { Badge } from '../../../../components/ui/badge'
import { Button } from '../../../../components/ui/button'
import { Card, CardContent } from '../../../../components/ui/card'
import { opsFetch } from '../../../../lib/auth/client-session'
import { requireSuperAdminPage } from '../../../../lib/mercado/page-auth'
import { isVendorCategory, VENDOR_CATEGORY_LABEL } from '../../../../lib/mercado/categories'
import { claimReviewPath, type OperatorApplication } from '../../../../lib/mercado/claims'
import {
  mercadoPresencePlanAdminLabel,
  type VendorApplicationStatus,
} from '../../../../lib/mercado/inscription-schema'
import {
  MERCADO_APPLICATIONS_ADMIN_API_PATH,
  mercadoAdminEditPath,
  mercadoAdminListPath,
  mercadoAdminNewPath,
  mercadoVendorPath,
} from '../../../../lib/mercado/paths'
import { formatDateTimeForHonduras } from '../../../../lib/timezone'

const MANUAL_STATUSES: VendorApplicationStatus[] = ['received', 'reviewed', 'rejected']

const STATUS_LABEL: Record<VendorApplicationStatus, string> = {
  received: 'Recibida',
  reviewed: 'En revisión',
  approved: 'Aprobada (ficha)',
  rejected: 'Descartada',
}

type StatusFilter = 'all' | VendorApplicationStatus
type KindFilter = 'all' | 'new' | 'claim'

/** Claims compare against a listing that already exists; everything else becomes a new one. */
function isClaim(row: OperatorApplication): boolean {
  return Boolean(row.claim_vendor_id)
}

function statusClass(status: VendorApplicationStatus): string {
  if (status === 'approved') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
  if (status === 'reviewed') return 'bg-sky-500/15 text-sky-300 border-sky-400/30'
  if (status === 'rejected') return 'bg-white/10 text-gray-300 border-white/20'
  return 'bg-amber-500/15 text-amber-300 border-amber-400/30'
}

function ClaimedListing({ row }: { row: OperatorApplication }) {
  const listing = row.claimed_listing
  if (!listing) return null
  const approvedHere = row.vendor_id === listing.id
  return (
    <div className="rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-sm">
      <p className="text-white">
        Dice que es suya la ficha <span className="font-semibold">{listing.name}</span>
      </p>
      <p className={listing.is_unclaimed || approvedHere ? 'text-white/70' : 'text-amber-200'}>
        {approvedHere
          ? 'Aprobaste este reclamo: la ficha es de este negocio.'
          : listing.is_unclaimed
            ? 'Todavía nadie la ha confirmado.'
            : 'La ficha ya tiene un dueño confirmado. Este reclamo no se puede aprobar.'}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
        {listing.status === 'active' ? (
          <Link
            href={mercadoVendorPath(listing.slug)}
            target="_blank"
            className="text-amber-200 underline-offset-2 hover:underline"
          >
            Ver ficha pública
          </Link>
        ) : (
          <span className="text-white/60">No se ve en el directorio (inactiva)</span>
        )}
        <Link
          href={mercadoAdminEditPath(listing.id)}
          className="text-amber-200 underline-offset-2 hover:underline"
        >
          Editar ficha
        </Link>
      </div>
    </div>
  )
}

/** What the owner sent for the public page. Requests from before the form asked for it have none. */
function SentDetails({ row }: { row: OperatorApplication }) {
  if (!row.category && !row.description && !row.hours_note && row.photos.length === 0) return null
  return (
    <div className="space-y-1 text-sm text-white/75">
      {isVendorCategory(row.category) ? <p>Categoría: {VENDOR_CATEGORY_LABEL[row.category]}</p> : null}
      {row.description ? <p className="break-words">{row.description}</p> : null}
      {row.hours_note ? <p>Horario: {row.hours_note}</p> : null}
      {row.photos.length > 0 ? (
        <ul className="flex flex-wrap gap-2 pt-1">
          {row.photos.map((photo, index) => (
            <li key={photo.path}>
              <img
                src={photo.url}
                alt={`Foto ${index + 1} que envió ${row.business_name}`}
                loading="lazy"
                className="h-20 w-28 rounded-lg object-cover ring-1 ring-white/20"
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** Next step for a request: open its listing, review the claim or create the listing. */
function MainAction({ row }: { row: OperatorApplication }) {
  if (row.vendor_id) {
    return (
      <Button size="sm" variant="outline" asChild>
        <Link href={mercadoAdminEditPath(row.vendor_id)}>Ver ficha</Link>
      </Button>
    )
  }
  if (row.claim_vendor_id) {
    if (row.status === 'rejected' || !row.claimed_listing?.is_unclaimed) return null
    return (
      <Button size="sm" asChild>
        <Link href={claimReviewPath(row.claim_vendor_id, row.id)}>Revisar y aprobar</Link>
      </Button>
    )
  }
  return (
    <Button size="sm" asChild>
      <Link href={mercadoAdminNewPath(row.id)}>Crear ficha</Link>
    </Button>
  )
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const auth = await requireSuperAdminPage(ctx)
  if (!auth.ok) return { redirect: auth.redirect }
  return { props: { operatorEmail: auth.email ?? '' } }
}

export default function MercadoSolicitudesPage({ operatorEmail }: { operatorEmail: string }) {
  const [rows, setRows] = useState<OperatorApplication[]>([])
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await opsFetch(MERCADO_APPLICATIONS_ADMIN_API_PATH, { credentials: 'include' })
      const body = (await res.json().catch(() => ({}))) as {
        applications?: OperatorApplication[]
        error?: string
      }
      if (!res.ok) throw new Error(body.error || 'No se pudieron cargar las solicitudes')
      setRows(body.applications ?? [])
      setError(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las solicitudes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          (statusFilter === 'all' || row.status === statusFilter) &&
          (kindFilter === 'all' || isClaim(row) === (kindFilter === 'claim'))
      ),
    [rows, statusFilter, kindFilter]
  )

  async function patchStatus(row: OperatorApplication, status: VendorApplicationStatus) {
    const { id } = row
    if (status === 'rejected') {
      const ok = window.confirm(
        isClaim(row)
          ? `¿Descartar el reclamo de ${row.merchant_name} sobre «${row.claimed_listing?.name ?? row.business_name}»? La ficha queda como está.`
          : `¿Descartar la solicitud de «${row.business_name}»?`
      )
      if (!ok) return
    }
    setSavingId(id)
    try {
      const res = await opsFetch(MERCADO_APPLICATIONS_ADMIN_API_PATH, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(body.error || 'No se pudo actualizar')
      setRows((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <MercadoAdminShell operatorEmail={operatorEmail}>
      <Head>
        <title>Solicitudes mercado | Mercado Digital</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="space-y-6 p-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Mercado Digital — Solicitudes</h1>
            <p className="mt-1 text-sm text-white/60">
              Negocios que quieren aparecer en el directorio, o que dicen que una ficha es suya. Nada
              se publica ni cambia hasta que tú lo apruebes.
            </p>
            <Link
              href={mercadoAdminListPath()}
              className="mt-2 inline-block text-sm text-amber-200 underline-offset-2 hover:underline"
            >
              Ir a fichas publicadas
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Tipo de solicitud"
              value={kindFilter}
              onChange={(event) => setKindFilter(event.target.value as KindFilter)}
              className="h-10 rounded-lg border border-white/20 bg-white/10 px-3 text-white"
            >
              <option value="all">Nuevas y reclamos</option>
              <option value="new">Negocios nuevos</option>
              <option value="claim">Reclamos de ficha</option>
            </select>
            <select
              aria-label="Estado"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="h-10 rounded-lg border border-white/20 bg-white/10 px-3 text-white"
            >
              <option value="all">Todos los estados</option>
              <option value="received">Recibidas</option>
              <option value="reviewed">En revisión</option>
              <option value="approved">Aprobadas</option>
              <option value="rejected">Descartadas</option>
            </select>
          </div>
        </header>

        {error ? (
          <Card variant="glass">
            <CardContent className="p-5">
              <p className="text-sm text-red-400">{error}</p>
              <Button variant="outline" className="mt-3" onClick={() => void load()}>
                Reintentar
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {loading ? (
          <p className="text-sm text-white/70">Cargando solicitudes…</p>
        ) : visible.length === 0 ? (
          <Card variant="glass">
            <CardContent className="p-6 text-sm text-white/60">
              {rows.length === 0 ? 'Aún no hay solicitudes.' : 'No hay solicitudes con ese filtro.'}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {visible.map((row) => (
              <Card key={row.id} variant="glass">
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-white">{row.business_name}</p>
                      <p className="text-sm text-white/70">{row.merchant_name}</p>
                      <p className="text-sm text-white/70">
                        Dirección o ubicación: {row.stall_number}
                      </p>
                      <p className="text-sm text-white/70">WhatsApp {row.whatsapp}</p>
                      <p className="text-sm text-white/70">
                        Plan {mercadoPresencePlanAdminLabel(row.presence_plan)}
                        {row.presence_plan === 'featured_vip'
                          ? ' · el pago se coordina aparte'
                          : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isClaim(row) ? (
                        <Badge className="border-violet-400/30 bg-violet-500/15 text-violet-200">
                          Reclamo de ficha
                        </Badge>
                      ) : null}
                      <Badge className={statusClass(row.status)}>{STATUS_LABEL[row.status]}</Badge>
                    </div>
                  </div>
                  <SentDetails row={row} />
                  <ClaimedListing row={row} />
                  <p className="text-xs text-white/60">
                    {formatDateTimeForHonduras(row.created_at)}
                    {row.authorized_at
                      ? ` · autorizó ${formatDateTimeForHonduras(row.authorized_at)}`
                      : ''}
                    {row.notified_at ? ' · correo de aviso enviado' : ' · correo de aviso pendiente'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {MANUAL_STATUSES.map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={row.status === status ? 'default' : 'outline'}
                        disabled={
                          savingId === row.id ||
                          row.status === status ||
                          Boolean(row.vendor_id && status !== 'rejected')
                        }
                        onClick={() => void patchStatus(row, status)}
                      >
                        {STATUS_LABEL[status]}
                      </Button>
                    ))}
                    <MainAction row={row} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MercadoAdminShell>
  )
}
