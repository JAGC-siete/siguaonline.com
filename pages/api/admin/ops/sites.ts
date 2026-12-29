import type { NextApiRequest, NextApiResponse } from 'next'
import { requireSuperAdmin } from '../../../../lib/auth/api-auth'
import { logger } from '../../../../lib/logger'
import { createAdminClient } from '../../../../lib/supabase/admin'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Método no permitido' })
  }
  const operator = await requireSuperAdmin(req, res, 'sites_list')
  if (!operator) return

  try {
    const db = createAdminClient()
    const { data, error } = await db
      .from('sites')
      .select('id, lead_id, title, slug, template_type, status, published_at, created_at')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw error

    // Separate and forgiving: the sites list must keep working even if this read fails.
    const { data: listings, error: listingsErr } = await db
      .from('mercado_vendors')
      .select('id, name, site_id')
      .not('site_id', 'is', null)
    if (listingsErr) logger.error('sites listings', { error: listingsErr.message })
    const bySite = new Map((listings ?? []).map((row) => [row.site_id as string, { id: row.id, name: row.name }]))

    return res.status(200).json({
      sites: (data ?? []).map((site) => ({ ...site, sigua_listing: bySite.get(site.id) ?? null })),
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'No se pudieron leer los sites'
    return res.status(500).json({ error: message })
  }
}
