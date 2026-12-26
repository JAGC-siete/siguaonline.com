/**
 * Publishes one photo that came with a request: copies it from the private bucket to the public one
 * and answers with its URL. It does not touch any listing; the operator still has to save the form.
 */

import { randomUUID } from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { requireSuperAdmin } from '../../../../../lib/auth/api-auth'
import { logger } from '../../../../../lib/logger'
import { VENDOR_APPLICATIONS_TABLE } from '../../../../../lib/mercado/inscription-schema'
import { MERCADO_APPLICATION_PHOTOS_BUCKET, MERCADO_STORAGE_BUCKET } from '../../../../../lib/mercado/paths'
import { createMercadoAdminClient } from '../../../../../lib/mercado/vendors-db'

const bodySchema = z.object({
  applicationId: z.string().uuid(),
  path: z.string().min(1).max(200),
})

const FAILED_MESSAGE = 'No se pudo usar la foto. Intenta de nuevo.'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const operator = await requireSuperAdmin(req, res, 'mercado.application-photo', 'mercado')
  if (!operator) return

  const parsed = bodySchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Falta la foto que quieres usar.' })
  const { applicationId, path } = parsed.data

  const adminClient = createMercadoAdminClient()
  const { data: application, error: readError } = await adminClient
    .from(VENDOR_APPLICATIONS_TABLE)
    .select('photo_paths')
    .eq('id', applicationId)
    .maybeSingle<{ photo_paths: string[] }>()

  if (readError) {
    logger.error('mercado application photo read', { error: readError.message })
    return res.status(500).json({ error: FAILED_MESSAGE })
  }
  if (!application?.photo_paths.includes(path)) {
    return res.status(404).json({ error: 'Esa foto no es de esta solicitud.' })
  }

  const { data: file, error: downloadError } = await adminClient.storage
    .from(MERCADO_APPLICATION_PHOTOS_BUCKET)
    .download(path)
  if (downloadError || !file) {
    logger.error('mercado application photo download', { error: downloadError?.message })
    return res.status(500).json({ error: FAILED_MESSAGE })
  }

  const publicPath = `vendors/product/${randomUUID()}.jpg`
  const publicBucket = adminClient.storage.from(MERCADO_STORAGE_BUCKET)
  const { error: uploadError } = await publicBucket.upload(publicPath, Buffer.from(await file.arrayBuffer()), {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (uploadError) {
    logger.error('mercado application photo publish', { error: uploadError.message })
    return res.status(500).json({ error: FAILED_MESSAGE })
  }

  return res.status(201).json({ url: publicBucket.getPublicUrl(publicPath).data.publicUrl })
}
