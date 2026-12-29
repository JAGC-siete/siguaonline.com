/**
 * Server only: reads a Webycitas site to list it in Sigua Online. Service role, so every caller
 * must already be behind requireSuperAdmin.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { landingPublicUrl } from '../landings/paths'
import { VENDORS_TABLE } from './schema'
import { listingWebsiteUrl, siteToListingDraft, type PublishedSiteSource, type SiteListingDraft } from './site-listing'

export type SiteForListing = {
  site: { id: string; title: string; slug: string }
  draft: SiteListingDraft
  /** null on a dev server: the link would point to localhost. */
  websiteUrl: string | null
  /** The listing already made from this site, if any. */
  listing: { id: string; name: string } | null
}

export type SiteForListingResult =
  | { ok: true; value: SiteForListing }
  | { ok: false; status: 404 | 409 | 500; error: string }

export async function readSiteForListing(db: SupabaseClient, siteId: string): Promise<SiteForListingResult> {
  const { data: site, error } = await db
    .from('sites')
    .select('id, title, slug, status, published_content_json, lead:leads!sites_lead_id_fkey(rubro)')
    .eq('id', siteId)
    .maybeSingle()

  if (error) return { ok: false, status: 500, error: 'No se pudo leer la página del negocio.' }
  if (!site) return { ok: false, status: 404, error: 'No encontramos esa página.' }
  // The draft copies what the public already sees, so an unpublished page has nothing to copy yet.
  if (site.status !== 'published' || !site.published_content_json) {
    return {
      ok: false,
      status: 409,
      error: 'Esa página todavía no está publicada. Publícala en Webycitas y vuelve a intentarlo.',
    }
  }

  const { data: listing, error: listingErr } = await db
    .from(VENDORS_TABLE)
    .select('id, name')
    .eq('site_id', site.id)
    .maybeSingle()
  if (listingErr) return { ok: false, status: 500, error: 'No se pudo revisar si ya tiene ficha.' }

  const lead = Array.isArray(site.lead) ? site.lead[0] : site.lead
  return {
    ok: true,
    value: {
      site: { id: site.id, title: site.title, slug: site.slug },
      draft: siteToListingDraft(site.published_content_json as PublishedSiteSource, lead?.rubro ?? null),
      websiteUrl: listingWebsiteUrl(landingPublicUrl(site.slug)),
      listing: listing ?? null,
    },
  }
}
