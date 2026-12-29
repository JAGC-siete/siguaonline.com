/**
 * Draft of a Sigua Online listing from a Webycitas client's published page.
 * Guard: JWT super_admin. Read: service role. Writes nothing: the listing is created by POST
 * /vendors with siteId, after the operator reviews the form.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { requireSuperAdmin } from '../../../../../lib/auth/api-auth'
import { logger } from '../../../../../lib/logger'
import { readSiteForListing } from '../../../../../lib/mercado/site-listing-db'
import { createMercadoAdminClient } from '../../../../../lib/mercado/vendors-db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const operator = await requireSuperAdmin(req, res, 'mercado.site_draft', 'mercado')
  if (!operator) return

  const siteId = z.string().uuid().safeParse(req.query.siteId)
  if (!siteId.success) return res.status(404).json({ error: 'No encontramos esa página.' })

  try {
    const result = await readSiteForListing(createMercadoAdminClient(), siteId.data)
    if (!result.ok) return res.status(result.status).json({ error: result.error })
    return res.status(200).json(result.value)
  } catch (error: unknown) {
    logger.error('mercado site draft', { error: error instanceof Error ? error.message : 'Unknown' })
    return res.status(500).json({ error: 'Error interno' })
  }
}
