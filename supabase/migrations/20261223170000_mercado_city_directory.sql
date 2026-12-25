-- The directory now lists businesses across Siguatepeque, not only San Pablo market stalls.
-- Additive or looser only, so the code already in production keeps working. Apply it BEFORE
-- deploying the code that reads these columns: anon selects them by name.

ALTER TABLE public.mercado_vendors
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS is_unclaimed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS data_sources jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.mercado_vendors.stall_location IS
  'Stall or aisle inside the San Pablo market. NULL when the business is elsewhere in the city.';
COMMENT ON COLUMN public.mercado_vendors.address IS
  'Street address of a business outside the San Pablo market.';
COMMENT ON COLUMN public.mercado_vendors.is_unclaimed IS
  'true = listed from public sources; the owner has not confirmed it yet.';
COMMENT ON COLUMN public.mercado_vendors.data_sources IS
  'Operator only, never granted to anon: [{field, url, checked_on}] behind each published fact.';

ALTER TABLE public.mercado_vendors
  DROP CONSTRAINT IF EXISTS mercado_vendors_address_len,
  DROP CONSTRAINT IF EXISTS mercado_vendors_phone_len,
  DROP CONSTRAINT IF EXISTS mercado_vendors_coordinates,
  DROP CONSTRAINT IF EXISTS mercado_vendors_contact_required,
  DROP CONSTRAINT IF EXISTS mercado_vendors_data_sources_array,
  DROP CONSTRAINT IF EXISTS mercado_vendors_category_allowed,
  DROP CONSTRAINT IF EXISTS mercado_vendors_payment_methods_allowed;

ALTER TABLE public.mercado_vendors
  ALTER COLUMN whatsapp DROP NOT NULL,
  ALTER COLUMN payment_methods SET DEFAULT ARRAY[]::text[];

ALTER TABLE public.mercado_vendors
  ADD CONSTRAINT mercado_vendors_address_len CHECK (
    address IS NULL OR length(trim(address)) BETWEEN 5 AND 160
  ),
  ADD CONSTRAINT mercado_vendors_phone_len CHECK (
    phone IS NULL OR (
      length(trim(phone)) BETWEEN 8 AND 30
      AND length(regexp_replace(phone, '\D', '', 'g')) >= 8
    )
  ),
  ADD CONSTRAINT mercado_vendors_coordinates CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR (
      latitude IS NOT NULL AND longitude IS NOT NULL
      AND latitude BETWEEN -90 AND 90
      AND longitude BETWEEN -180 AND 180
    )
  ),
  ADD CONSTRAINT mercado_vendors_contact_required CHECK (
    whatsapp IS NOT NULL OR phone IS NOT NULL
  ),
  ADD CONSTRAINT mercado_vendors_data_sources_array CHECK (jsonb_typeof(data_sources) = 'array'),
  ADD CONSTRAINT mercado_vendors_category_allowed CHECK (
    category IN (
      'comida', 'verduras', 'frutas', 'carnes', 'granos', 'abarrotes',
      'ropa', 'calzado', 'artesanias', 'ferreteria', 'salud', 'belleza',
      'hospedaje', 'servicios', 'otros'
    )
  ),
  ADD CONSTRAINT mercado_vendors_payment_methods_allowed CHECK (
    payment_methods <@ ARRAY['efectivo', 'transferencia_bac']::text[]
  );

GRANT SELECT (address, phone, latitude, longitude, is_unclaimed)
  ON public.mercado_vendors TO anon, authenticated;

-- A claim is an application that names the listing it wants to take over. Nothing on the listing
-- changes until the operator approves it.
ALTER TABLE public.mercado_vendor_applications
  ADD COLUMN IF NOT EXISTS claim_vendor_id uuid
    REFERENCES public.mercado_vendors(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.mercado_vendor_applications.claim_vendor_id IS
  'Existing listing the applicant says is theirs. vendor_id is only set on approval.';
COMMENT ON COLUMN public.mercado_vendor_applications.stall_number IS
  'Address or location as the applicant typed it (market stall or anywhere in the city).';

CREATE INDEX IF NOT EXISTS idx_mercado_vendor_applications_claim_vendor
  ON public.mercado_vendor_applications (claim_vendor_id)
  WHERE claim_vendor_id IS NOT NULL;

ALTER TABLE public.mercado_vendor_applications
  DROP CONSTRAINT IF EXISTS mercado_vendor_applications_stall_number_len;
ALTER TABLE public.mercado_vendor_applications
  ADD CONSTRAINT mercado_vendor_applications_stall_number_len CHECK (
    length(trim(stall_number)) BETWEEN 1 AND 120
  );
