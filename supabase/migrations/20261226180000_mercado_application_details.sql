-- The sign-up form now asks for what a listing needs (category, description, hours, photos), and
-- calls are counted next to WhatsApp clicks. Additive only: the code already in production keeps
-- working. Apply it BEFORE deploying the code that writes these columns.

ALTER TABLE public.mercado_vendor_applications
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS hours_note text,
  ADD COLUMN IF NOT EXISTS photo_paths text[] NOT NULL DEFAULT ARRAY[]::text[];

COMMENT ON COLUMN public.mercado_vendor_applications.category IS
  'NULL on a claim (the listing already has one) and on requests older than this column.';
COMMENT ON COLUMN public.mercado_vendor_applications.photo_paths IS
  'Files in the private bucket mercado-solicitudes. The operator copies the good ones to the public bucket.';

ALTER TABLE public.mercado_vendor_applications
  DROP CONSTRAINT IF EXISTS mercado_vendor_applications_category_allowed,
  DROP CONSTRAINT IF EXISTS mercado_vendor_applications_description_len,
  DROP CONSTRAINT IF EXISTS mercado_vendor_applications_hours_note_len,
  DROP CONSTRAINT IF EXISTS mercado_vendor_applications_photo_paths_len;

ALTER TABLE public.mercado_vendor_applications
  ADD CONSTRAINT mercado_vendor_applications_category_allowed CHECK (
    category IS NULL OR category IN (
      'comida', 'verduras', 'frutas', 'carnes', 'granos', 'abarrotes',
      'ropa', 'calzado', 'artesanias', 'ferreteria', 'salud', 'belleza',
      'hospedaje', 'servicios', 'otros'
    )
  ),
  ADD CONSTRAINT mercado_vendor_applications_description_len CHECK (
    description IS NULL OR length(trim(description)) BETWEEN 10 AND 500
  ),
  ADD CONSTRAINT mercado_vendor_applications_hours_note_len CHECK (
    hours_note IS NULL OR length(trim(hours_note)) BETWEEN 2 AND 80
  ),
  ADD CONSTRAINT mercado_vendor_applications_photo_paths_len CHECK (cardinality(photo_paths) <= 4);

-- Private: anyone can send photos through the form, so nobody may see them by URL until the
-- operator has looked at them. No policy on purpose: only the service role reads and writes.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('mercado-solicitudes', 'mercado-solicitudes', false, 1048576, ARRAY['image/jpeg']::text[])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.mercado_wa_clicks
  ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'whatsapp';
ALTER TABLE public.mercado_wa_clicks
  DROP CONSTRAINT IF EXISTS mercado_wa_clicks_channel_allowed;
ALTER TABLE public.mercado_wa_clicks
  ADD CONSTRAINT mercado_wa_clicks_channel_allowed CHECK (channel IN ('whatsapp', 'phone'));

COMMENT ON TABLE public.mercado_wa_clicks IS
  'Taps on a listing''s WhatsApp or call button (see channel). No personal data.';
