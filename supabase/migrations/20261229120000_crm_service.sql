-- CRM (Clientes) becomes its own contracted service, decoupled from booking.
--
-- Apply BEFORE deploying the code that ships `crm`: until this runs, the old
-- leads_services_check rejects magnet submissions that pick "Clientes (CRM)".
--
-- customers RLS already filters by the owner's site only (not by service), so
-- no policy changes are needed.

BEGIN;

-- 1) crm is a valid service; a business can now hold up to 5.
ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_services_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_services_check CHECK (
    cardinality(services) BETWEEN 1 AND 5
    AND services <@ ARRAY['landing'::text, 'booking'::text, 'inventory'::text, 'accounting'::text, 'crm'::text]
  );

COMMENT ON COLUMN public.leads.services IS
  'Módulos contratados: landing, booking, inventory, accounting, crm. Gobierna el sidebar del panel.';

-- 2) Businesses that had Clientes through booking keep it.
UPDATE public.leads
SET services = array_append(services, 'crm')
WHERE 'booking' = ANY (services)
  AND NOT ('crm' = ANY (services));

COMMIT;
