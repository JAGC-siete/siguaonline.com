-- The home form asks for WhatsApp first; email becomes optional.
-- Leads without email get no owner account until ops invites one by hand.
ALTER TABLE public.leads ALTER COLUMN email DROP NOT NULL;

ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_email_not_blank;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_email_not_blank CHECK (email IS NULL OR length(trim(email::text)) > 0);
