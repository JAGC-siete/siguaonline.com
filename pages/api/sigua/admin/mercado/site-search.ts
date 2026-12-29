/**
 * Published Webycitas pages that are not in the directory yet, for "Nueva ficha".
 * Guard: JWT super_admin. Read: service role. At most SITE_SEARCH_LIMIT rows, filtered in the database.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { requireSuperAdmin } from '../../../../../lib/auth/api-auth'
import { logger } from '../../../../../lib/logger'
import { SITE_SEARCH_LIMIT, siteSearchPattern, type SiteSearchResult } from '../../../../../lib/mercado/site-listing'
import { createMercadoAdminClient } from '../../../../../lib/mercado/vendors-db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const operator = await requireSuperAdmin(req, res, 'mercado.site_search', 'mercado')
  if (!operator) return

  try {
    // Anti-join: the embedded listing must be missing, so a page with a listing never shows up.
    const { data, error } = await createMercadoAdminClient()
      .from('sites')
      .select('id, title, slug, mercado_vendors!left(id)')
      .eq('status', 'published')
      .is('mercado_vendors', null)
      .ilike('title', siteSearchPattern(req.query.q))
      .order('title')
      .limit(SITE_SEARCH_LIMIT)

    if (error) {
      logger.error('mercado site search', { error: error.message })
      return res.status(500).json({ error: 'No se pudieron buscar las páginas.' })
    }
    const sites: SiteSearchResult[] = (data ?? []).map(({ id, title, slug }) => ({ id, title, slug }))
    return res.status(200).json({ sites })
  } catch (error: unknown) {
    logger.error('mercado site search', { error: error instanceof Error ? error.message : 'Unknown' })
    return res.status(500).json({ error: 'Error interno' })
  }
}
