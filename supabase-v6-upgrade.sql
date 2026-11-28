-- =====================================================================
-- Mizan AI App v6 Super Upgrade Migration (Referral System)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS referred_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS referrals_count integer NOT NULL DEFAULT 0;

-- تعبئة كود الدعوة تلقائياً لكل المستخدمين الحاليين بناءً على user_code
UPDATE public.profiles
SET referral_code = COALESCE(user_code, 'MZ-' || substr(id::text, 1, 6))
WHERE referral_code IS NULL OR referral_code = '';

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
