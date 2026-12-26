/**
 * Bandeja de solicitudes de /inscripcion.
 * Lee mercado_vendor_applications. No toca leads ni sites.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { requireSuperAdmin } from '../../../../../lib/auth/api-auth'
import { logger } from '../../../../../lib/logger'
import {
  VENDOR_APPLICATIONS_TABLE,
  VENDOR_APPLICATION_STATUSES,
} from '../../../../../lib/mercado/inscription-schema'
import type { ApplicationPhoto } from '../../../../../lib/mercado/claims'
import { MERCADO_APPLICATION_PHOTOS_BUCKET } from '../../../../../lib/mercado/paths'
import { createMercadoAdminClient } from '../../../../../lib/mercado/vendors-db'

const MAX_ROWS = 500

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(VENDOR_APPLICATION_STATUSES),
})

/** Three foreign keys link both tables, so the embed names the one that means "claimed listing". */
const LIST_COLUMNS =
  'id, stall_number, merchant_name, business_name, whatsapp, presence_plan, authorized_at, authorization_text, status, source, notified_at, created_at, category, description, hours_note, photo_paths, vendor_id, claim_vendor_id, claimed_listing:mercado_vendors!mercado_vendor_applications_claim_vendor_id_fkey(id, name, slug, status, is_unclaimed)'

const PHOTO_LINK_SECONDS = 60 * 60

/** Temporary links for the open requests. If they fail the inbox still loads, without photos. */
async function signPhotos(
  adminClient: ReturnType<typeof createMercadoAdminClient>,
  paths: string[]
): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map()
  const { data, error } = await adminClient.storage
    .from(MERCADO_APPLICATION_PHOTOS_BUCKET)
    .createSignedUrls(paths, PHOTO_LINK_SECONDS)
  if (error) logger.error('Error firmando fotos de solicitudes', { error: error.message })
  return new Map((data ?? []).flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])))
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'PATCH') {
    res.setHeader('Allow', 'GET, PATCH')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const operator = await requireSuperAdmin(req, res, `mercado.applications.${req.method}`, 'mercado')
  if (!operator) return

  const adminClient = createMercadoAdminClient()

  try {
    if (req.method === 'GET') {
      const { data, error } = await adminClient
        .from(VENDOR_APPLICATIONS_TABLE)
        .select(LIST_COLUMNS)
        .order('created_at', { ascending: false })
        .limit(MAX_ROWS)

      if (error) {
        logger.error('Error listando solicitudes mercado', { error: error.message })
        return res.status(500).json({ error: 'No se pudieron cargar las solicitudes' })
      }

      const rows = data ?? []
      const openPaths = rows
        .filter((row) => row.status === 'received' || row.status === 'reviewed')
        .flatMap((row) => row.photo_paths as string[])
      const links = await signPhotos(adminClient, openPaths)

      return res.status(200).json({
        applications: rows.map(({ photo_paths: paths, ...row }) => ({
          ...row,
          photos: (paths as string[]).flatMap((path): ApplicationPhoto[] => {
            const url = links.get(path)
            return url ? [{ path, url }] : []
          }),
        })),
      })
    }

    const parsed = patchSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' })
    }

    const { id, status } = parsed.data
    if (status === 'approved') {
      return res.status(400).json({
        error: 'Para aprobar usa «Crear ficha» o, si es un reclamo, «Revisar y aprobar».',
      })
    }

    const { data, error } = await adminClient
      .from(VENDOR_APPLICATIONS_TABLE)
      .update({ status })
      .eq('id', id)
      .select('id, status, vendor_id')
      .maybeSingle()

    if (error) {
      logger.error('Error actualizando solicitud mercado', { id, error: error.message })
      return res.status(500).json({ error: 'No se pudo actualizar el estado' })
    }
    if (!data) {
      return res.status(404).json({ error: 'Solicitud no encontrada' })
    }

    return res.status(200).json({ application: data })
  } catch (error: unknown) {
    if (res.headersSent) return
    logger.error('Error en bandeja mercado', {
      error: error instanceof Error ? error.message : 'Unknown',
    })
    return res.status(500).json({ error: 'Error interno' })
  }
}
