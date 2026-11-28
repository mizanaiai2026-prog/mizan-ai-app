-- =====================================================================
-- Mizan AI App v13 Upgrade Migration (Mandatory Legal Consent + Subscription Cancellation)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS accepted_terms_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS subscription_cancelled_at timestamptz NULL;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
