-- =====================================================================
-- Mizan AI App v5 Upgrade Migration
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. تسلسل الأرقام التعريفية التلقائية للمستخدمين (MZ-10001, MZ-10002, ...)
CREATE SEQUENCE IF NOT EXISTS public.mizan_user_code_seq START 10001;

-- 2. إضافة أعمدة User ID والبيانات الديموغرافية في جدول profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS user_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS age integer NULL,
  ADD COLUMN IF NOT EXISTS gender text NOT NULL DEFAULT '';

-- تعبئة user_code لأي مستخدم قديم ليس لديه كود بعد
UPDATE public.profiles
SET user_code = 'MZ-' || nextval('public.mizan_user_code_seq')::text
WHERE user_code IS NULL OR user_code = '';

-- جعل توليد user_code تلقائياً لأي مستخدم جديد
ALTER TABLE public.profiles
  ALTER COLUMN user_code SET DEFAULT ('MZ-' || nextval('public.mizan_user_code_seq')::text);

-- 3. التأكد من وجود جدولي أكواد الخصم والتفعيل بشكل سليم بدون أي تعارض
CREATE TABLE IF NOT EXISTS public.promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  reward_type text NOT NULL DEFAULT 'activate_plus',
  discount_percent integer NOT NULL DEFAULT 0,
  duration_days integer NOT NULL DEFAULT 30,
  max_uses integer NOT NULL DEFAULT 100,
  used_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promo_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_id uuid NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (promo_id, user_id)
);

-- 4. منح الصلاحيات الكاملة لـ service_role (يحل أي خطأ في إنشاء الأكواد)
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.mizan_user_code_seq TO anon, authenticated, service_role;
GRANT SELECT ON public.promo_codes, public.promo_redemptions TO authenticated;
