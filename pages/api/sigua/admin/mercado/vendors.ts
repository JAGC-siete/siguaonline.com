/**
 * CRUD operador de fichas mercado_vendors.
 * Guard: JWT super_admin. Escritura: service role.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { requireSuperAdmin } from '../../../../../lib/auth/api-auth'
import { normalizeEmail } from '../../../../../lib/auth/credentials'
import { logger } from '../../../../../lib/logger'
import {
  CLAIM_REFUSAL_MESSAGE,
  applicationToVendorDraft,
  claimRefusal,
  ownerConfirmationColumns,
  vendorUpdateColumns,
  type ClaimApplication,
} from '../../../../../lib/mercado/claims'
import {
  VENDOR_APPLICATIONS_TABLE,
  type VendorApplicationStatus,
} from '../../../../../lib/mercado/inscription-schema'
import {
  VENDORS_TABLE,
  VENDOR_CONTACT_REQUIRED_MESSAGE,
  parseCreateVendor,
  parseUpdateVendor,
  vendorStatusSchema,
} from '../../../../../lib/mercado/schema'
import {
  VENDOR_ADMIN_COLUMNS,
  createMercadoAdminClient,
  publicCardToInsert,
  type VendorRow,
  vendorRowToPublicCard,
} from '../../../../../lib/mercado/vendors-db'
import { resolveVipFields } from '../../../../../lib/mercado/vip'
import { revalidateMercadoPages } from '../../../../../lib/mercado/revalidate'
import { readSiteForListing } from '../../../../../lib/mercado/site-listing-db'

const uuidSchema = z.string().uuid()

/** strict: a body with any other field must go through the full update, not lose it here. */
const patchFlagsSchema = z
  .strictObject({
    id: uuidSchema,
    status: vendorStatusSchema.optional(),
    featured: z.boolean().optional(),
    vipExpiresAt: z.string().datetime({ offset: true }).nullable().optional(),
    vipNotes: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (v) =>
      v.status !== undefined ||
      v.featured !== undefined ||
      v.vipExpiresAt !== undefined ||
      v.vipNotes !== undefined,
    { message: 'Indica qué quieres cambiar.' }
  )

const OPEN_APPLICATION_STATUSES: VendorApplicationStatus[] = ['received', 'reviewed']

const UNIQUE_VIOLATION = '23505'

/** Unique indexes of mercado_vendors, in words the operator can act on. */
function duplicateMessage(error: { code?: string; message?: string } | null): string | null {
  if (error?.code !== UNIQUE_VIOLATION) return null
  const detail = error.message ?? ''
  if (detail.includes('slug')) return 'Ya hay otra ficha con ese slug. Escribe uno distinto.'
  if (detail.includes('contact_email')) return 'Ese correo ya está en otra ficha. Usa otro o quítalo.'
  if (detail.includes('application_id')) return 'Esa solicitud ya tiene ficha.'
  if (detail.includes('site_id')) return 'Esa página ya tiene ficha.'
  return null
}

function applyVipToUpdate(
  update: Record<string, unknown>,
  input: {
    featured?: boolean
    vipExpiresAt?: string | null
    vipNotes?: string | null
    previousFeatured?: boolean
    previousExpiresAt?: string | null
  }
) {
  const vip = resolveVipFields(input)
  if (vip.featured !== undefined) update.featured = vip.featured
  if (vip.vip_expires_at !== undefined) update.vip_expires_at = vip.vip_expires_at
  if (vip.vip_notes !== undefined) update.vip_notes = vip.vip_notes
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!['GET', 'POST', 'PATCH'].includes(req.method ?? '')) {
    res.setHeader('Allow', 'GET, POST, PATCH')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const operator = await requireSuperAdmin(req, res, `mercado.vendors.${req.method}`, 'mercado')
  if (!operator) return
  const operatorEmail = operator.email || operator.user.id

  const adminClient = createMercadoAdminClient()

  try {
    if (req.method === 'GET') {
      const { data, error } = await adminClient
        .from(VENDORS_TABLE)
        .select(VENDOR_ADMIN_COLUMNS)
        .order('featured', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(500)

      if (error) {
        logger.error('mercado vendors list', { error: error.message })
        return res.status(500).json({ error: 'No se pudieron cargar las fichas' })
      }

      return res.status(200).json({ vendors: data ?? [] })
    }

    if (req.method === 'PATCH') {
      const flags = patchFlagsSchema.safeParse(req.body)
      if (flags.success) {
        const { data: previous } = await adminClient
          .from(VENDORS_TABLE)
          .select('featured, vip_expires_at')
          .eq('id', flags.data.id)
          .maybeSingle()

        const patch: Record<string, unknown> = { updated_by: operatorEmail }
        if (flags.data.status !== undefined) patch.status = flags.data.status
        applyVipToUpdate(patch, {
          featured: flags.data.featured,
          vipExpiresAt: flags.data.vipExpiresAt,
          vipNotes: flags.data.vipNotes,
          previousFeatured: Boolean(previous?.featured),
          previousExpiresAt: (previous?.vip_expires_at as string | null) ?? null,
        })

        const { data, error } = await adminClient
          .from(VENDORS_TABLE)
          .update(patch)
          .eq('id', flags.data.id)
          .select(VENDOR_ADMIN_COLUMNS)
          .maybeSingle()

        if (error) {
          logger.error('mercado vendor flags', { error: error.message })
          return res.status(500).json({ error: 'No se pudo actualizar' })
        }
        if (!data) return res.status(404).json({ error: 'Ficha no encontrada' })
        await revalidateMercadoPages(res, [data as VendorRow])
        return res.status(200).json({ vendor: data })
      }

      const id = uuidSchema.safeParse(req.body?.id)
      if (!id.success) return res.status(400).json({ error: 'Falta la ficha que quieres cambiar.' })

      const isClaim = req.body?.claimApplicationId !== undefined
      const claimId = uuidSchema.safeParse(req.body?.claimApplicationId)
      if (isClaim && !claimId.success) {
        return res.status(400).json({ error: CLAIM_REFUSAL_MESSAGE.missing })
      }

      // Approving a claim is what confirms the owner, whatever the form says about it.
      const parsed = parseUpdateVendor(isClaim ? { ...req.body, isUnclaimed: false } : req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' })
      }

      const { data: previous, error: previousErr } = await adminClient
        .from(VENDORS_TABLE)
        .select(VENDOR_ADMIN_COLUMNS)
        .eq('id', id.data)
        .maybeSingle<VendorRow>()

      if (previousErr) {
        logger.error('mercado vendor read', { error: previousErr.message })
        return res.status(500).json({ error: 'No se pudo guardar la ficha' })
      }
      if (!previous) return res.status(404).json({ error: 'Ficha no encontrada' })

      if (claimId.success) {
        const [claim, linked] = await Promise.all([
          adminClient
            .from(VENDOR_APPLICATIONS_TABLE)
            .select('claim_vendor_id, vendor_id, status')
            .eq('id', claimId.data)
            .maybeSingle<ClaimApplication>(),
          adminClient
            .from(VENDOR_APPLICATIONS_TABLE)
            .select('id', { count: 'exact', head: true })
            .eq('vendor_id', previous.id),
        ])
        if (claim.error || linked.error) {
          logger.error('mercado claim read', { error: (claim.error ?? linked.error)?.message })
          return res.status(500).json({ error: 'No se pudo revisar el reclamo. No se guardó nada.' })
        }
        const refusal = claimRefusal(claim.data, previous, Boolean(linked.count))
        if (refusal) return res.status(409).json({ error: CLAIM_REFUSAL_MESSAGE[refusal], refusal })
      }

      const u = parsed.data
      const update: Record<string, unknown> = {
        ...vendorUpdateColumns(u),
        ...ownerConfirmationColumns(previous.is_unclaimed, u.isUnclaimed),
        updated_by: operatorEmail,
      }
      if (u.contactEmail) update.contact_email = normalizeEmail(u.contactEmail)
      // The next login with that email would take the listing back (see resolveOrClaimVendor).
      if (
        update.is_unclaimed === true &&
        (update.contact_email ?? previous.contact_email) === previous.contact_email
      ) {
        update.contact_email = null
      }
      if (previous.site_id) {
        // Every save follows the page: a new custom domain, or a page taken down (no dead link).
        const site = await readSiteForListing(adminClient, previous.site_id)
        if (site.ok) update.website_url = site.value.websiteUrl ?? previous.website_url ?? null
        else if (site.status !== 500) update.website_url = null
      }
      applyVipToUpdate(update, {
        featured: u.featured,
        vipExpiresAt: u.vipExpiresAt,
        vipNotes: u.vipNotes,
        previousFeatured: Boolean(previous.featured),
        previousExpiresAt: previous.vip_expires_at ?? null,
      })

      // A partial body is only valid together with what the listing already has.
      const next = { ...previous, ...update } as VendorRow
      if (!next.whatsapp && !next.phone) {
        return res.status(400).json({ error: VENDOR_CONTACT_REQUIRED_MESSAGE })
      }
      if ((next.latitude === null) !== (next.longitude === null)) {
        return res.status(400).json({ error: 'Escribe la latitud y la longitud, o borra las dos.' })
      }

      let write = adminClient.from(VENDORS_TABLE).update(update).eq('id', previous.id)
      // Two claims approved at the same time: only the first one finds the listing unclaimed.
      if (isClaim) write = write.eq('is_unclaimed', true)
      const { data, error } = await write.select(VENDOR_ADMIN_COLUMNS).maybeSingle<VendorRow>()

      if (error) {
        const duplicate = duplicateMessage(error)
        if (duplicate) return res.status(409).json({ error: duplicate })
        logger.error('mercado vendor update', { error: error.message })
        return res.status(500).json({ error: 'No se pudo guardar la ficha' })
      }
      if (!data) {
        return isClaim
          ? res.status(409).json({ error: CLAIM_REFUSAL_MESSAGE.listing_taken, refusal: 'listing_taken' })
          : res.status(404).json({ error: 'Ficha no encontrada' })
      }

      let approvalError: string | null = null
      if (data.is_unclaimed) {
        // Back to a pending claim, so another person's claim can be approved. It runs on every save
        // of an unconfirmed listing: saving again repairs a release that failed.
        const { error: releaseErr } = await adminClient
          .from(VENDOR_APPLICATIONS_TABLE)
          .update({ vendor_id: null, claim_vendor_id: data.id, status: 'reviewed' })
          .eq('vendor_id', data.id)
        if (releaseErr) {
          logger.error('mercado claim release', { vendorId: data.id, error: releaseErr.message })
          approvalError =
            'La ficha quedó guardada, pero sigue ligada a la solicitud anterior. Guárdala otra vez para desligarla.'
        }
      }
      if (claimId.success) {
        const { data: approved, error: approveErr } = await adminClient
          .from(VENDOR_APPLICATIONS_TABLE)
          .update({ status: 'approved', vendor_id: data.id })
          .eq('id', claimId.data)
          .eq('claim_vendor_id', data.id)
          .in('status', OPEN_APPLICATION_STATUSES)
          .is('vendor_id', null)
          .select('id')
          .maybeSingle()

        if (approveErr || !approved) {
          logger.error('mercado claim approve', { vendorId: data.id, error: approveErr?.message })
          approvalError =
            approveErr?.code === UNIQUE_VIOLATION
              ? 'La ficha quedó guardada y con dueño confirmado, pero ya está ligada a otra solicitud aprobada. Este reclamo sigue sin aprobar: revísalo en Solicitudes.'
              : 'La ficha quedó guardada y con dueño confirmado, pero la solicitud no quedó aprobada. Edita la ficha, quita la marca «El dueño ya confirmó estos datos», guarda y vuelve a aprobar el reclamo.'
        }
      }

      // After both writes: rebuilding pages is slow and must not sit between them.
      await revalidateMercadoPages(res, [previous, data])
      if (approvalError) return res.status(500).json({ error: approvalError, vendor: data })
      return res.status(200).json({ vendor: data })
    }

    if (req.body?.applicationId !== undefined) {
      const applicationId = uuidSchema.safeParse(req.body.applicationId)
      if (!applicationId.success) return res.status(404).json({ error: 'Solicitud no encontrada' })

      const { data: application, error: appErr } = await adminClient
        .from(VENDOR_APPLICATIONS_TABLE)
        .select('id, stall_number, business_name, whatsapp, category, description, hours_note, vendor_id, claim_vendor_id')
        .eq('id', applicationId.data)
        .maybeSingle()

      if (appErr) {
        logger.error('mercado promote read', { error: appErr.message })
        return res.status(500).json({ error: 'No se pudo leer la solicitud' })
      }
      if (!application) {
        return res.status(404).json({ error: 'Solicitud no encontrada' })
      }
      if (application.vendor_id) {
        return res.status(409).json({ error: 'Esa solicitud ya tiene ficha.' })
      }
      if (application.claim_vendor_id) {
        return res.status(409).json({
          error:
            'Esa solicitud reclama una ficha que ya existe. Apruébala desde Solicitudes con «Revisar y aprobar» para no crear una ficha repetida.',
        })
      }

      const parsed = parseCreateVendor({ ...applicationToVendorDraft(application), ...req.body })
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' })
      }

      const vip = resolveVipFields({
        featured: parsed.data.featured,
        vipExpiresAt: parsed.data.vipExpiresAt ?? null,
        vipNotes: parsed.data.vipNotes ?? null,
      })

      const { data: vendor, error: insertErr } = await adminClient
        .from(VENDORS_TABLE)
        .insert(
          publicCardToInsert({
            ...parsed.data,
            vipExpiresAt: vip.vip_expires_at ?? null,
            vipNotes: vip.vip_notes ?? null,
            applicationId: application.id,
            userId: operatorEmail,
          })
        )
        .select(VENDOR_ADMIN_COLUMNS)
        .single()

      if (insertErr || !vendor) {
        const duplicate = duplicateMessage(insertErr)
        if (duplicate) return res.status(409).json({ error: duplicate })
        logger.error('mercado promote insert', { error: insertErr?.message })
        return res.status(500).json({ error: 'No se pudo crear la ficha' })
      }

      const { error: approveErr } = await adminClient
        .from(VENDOR_APPLICATIONS_TABLE)
        .update({ status: 'approved', vendor_id: vendor.id })
        .eq('id', application.id)

      await revalidateMercadoPages(res, [vendor as VendorRow])

      if (approveErr) {
        logger.error('mercado promote approve', { vendorId: vendor.id, error: approveErr.message })
        return res.status(500).json({
          error:
            'La ficha se creó, pero la solicitud no quedó aprobada. No la crees otra vez: búscala en Fichas.',
          vendor,
        })
      }

      return res.status(201).json({
        vendor,
        card: vendorRowToPublicCard(vendor as VendorRow),
      })
    }

    // From a Webycitas page: the link back is read from the site here, never taken from the body.
    let fromSite: { siteId: string; websiteUrl: string | null } | null = null
    if (req.body?.siteId !== undefined) {
      const siteId = uuidSchema.safeParse(req.body.siteId)
      if (!siteId.success) return res.status(404).json({ error: 'No encontramos esa página.' })
      const site = await readSiteForListing(adminClient, siteId.data)
      if (!site.ok) return res.status(site.status).json({ error: site.error })
      if (site.value.listing) {
        return res.status(409).json({ error: `Esa página ya tiene ficha: ${site.value.listing.name}.` })
      }
      fromSite = { siteId: site.value.site.id, websiteUrl: site.value.websiteUrl }
    }

    const parsed = parseCreateVendor(req.body)
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' })
    }

    const vip = resolveVipFields({
      featured: parsed.data.featured,
      vipExpiresAt: parsed.data.vipExpiresAt ?? null,
      vipNotes: parsed.data.vipNotes ?? null,
    })

    const insert = publicCardToInsert({
      ...parsed.data,
      featured: vip.featured ?? parsed.data.featured,
      vipExpiresAt: vip.vip_expires_at ?? null,
      vipNotes: vip.vip_notes ?? null,
      siteId: fromSite?.siteId ?? null,
      websiteUrl: fromSite?.websiteUrl ?? null,
      userId: operatorEmail,
    })

    const { data: vendor, error } = await adminClient
      .from(VENDORS_TABLE)
      .insert(insert)
      .select(VENDOR_ADMIN_COLUMNS)
      .single()

    if (error || !vendor) {
      const duplicate = duplicateMessage(error)
      if (duplicate) return res.status(409).json({ error: duplicate })
      logger.error('mercado vendor create', { error: error?.message })
      return res.status(500).json({ error: 'No se pudo crear la ficha' })
    }

    await revalidateMercadoPages(res, [vendor as VendorRow])
    return res.status(201).json({ vendor })
  } catch (error: unknown) {
    if (res.headersSent) return
    logger.error('mercado vendors API', {
      error: error instanceof Error ? error.message : 'Unknown',
    })
    return res.status(500).json({ error: 'Error interno' })
  }
}
