-- A Webycitas client can also be listed in Sigua Online. The operator creates the listing from the
-- client's published page; the listing remembers which site it came from and links back to it.
-- Additive only: the code already in production keeps working. Apply it BEFORE deploying the code
-- that writes these columns.

ALTER TABLE public.mercado_vendors
  ADD COLUMN IF NOT EXISTS site_id uuid REFERENCES public.sites(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS website_url text;

-- One listing per site: two listings of the same business would show it twice in the directory.
CREATE UNIQUE INDEX IF NOT EXISTS mercado_vendors_site_id_key
  ON public.mercado_vendors (site_id)
  WHERE site_id IS NOT NULL;

ALTER TABLE public.mercado_vendors
  DROP CONSTRAINT IF EXISTS mercado_vendors_website_url_https;

ALTER TABLE public.mercado_vendors
  ADD CONSTRAINT mercado_vendors_website_url_https CHECK (
    website_url IS NULL OR (website_url ~ '^https://[^\s]+$' AND length(website_url) <= 300)
  );

COMMENT ON COLUMN public.mercado_vendors.site_id IS
  'Operator only, never granted to anon: the Webycitas site this listing was created from.';
COMMENT ON COLUMN public.mercado_vendors.website_url IS
  'Public link to the business''s own page. Set by the server from the linked site, never typed.';

-- The public directory shows the link; site_id stays server-side. No UPDATE grant: owners of a
-- listing cannot point it somewhere else.
GRANT SELECT (website_url) ON public.mercado_vendors TO anon;
