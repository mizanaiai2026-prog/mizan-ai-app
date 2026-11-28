-- =====================================================================
-- Mizan AI App v3 Upgrade Migration
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. إضافة أعمدة الاشتراكات والحظر وبيانات التطبيق في جدول profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS app_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS plan_billing_cycle text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS account_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS suspended_until timestamptz NULL,
  ADD COLUMN IF NOT EXISTS ban_reason text DEFAULT '';

-- التأكد من إزالة أي قيود قديمة قد تمنع تحديث plan أو account_status
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_plan_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_plan_check CHECK (plan IN ('free', 'plus'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_account_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_status_check CHECK (account_status IN ('active', 'suspended', 'banned'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_plan_billing_cycle_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_plan_billing_cycle_check CHECK (plan_billing_cycle IN ('free', 'monthly', 'yearly', 'lifetime'));

-- 2. جدول إعدادات النظام العامة للوحة الإدارة (App Settings)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id text PRIMARY KEY DEFAULT 'global',
  plus_monthly_price numeric NOT NULL DEFAULT 99,
  plus_yearly_price numeric NOT NULL DEFAULT 999,
  plus_lifetime_price numeric NOT NULL DEFAULT 2499,
  maintenance_mode boolean NOT NULL DEFAULT false,
  maintenance_message text NOT NULL DEFAULT 'التطبيق تحت الصيانة حالياً، سنعود قريباً.',
  announcement_text text NOT NULL DEFAULT '',
  ads_enabled_global boolean NOT NULL DEFAULT true,
  ai_enabled_global boolean NOT NULL DEFAULT true,
  support_contact text NOT NULL DEFAULT 'support@mizan-ai.app',
  min_app_version text NOT NULL DEFAULT '1.0.0',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (id) VALUES ('global') ON CONFLICT (id) DO NOTHING;

-- 3. التأكد من وجود عمود promo_code في manual_payments
ALTER TABLE public.manual_payments
  ADD COLUMN IF NOT EXISTS promo_code text DEFAULT '',
  ADD COLUMN IF NOT EXISTS billing_cycle text DEFAULT 'monthly';

-- 4. منح الصلاحيات الكاملة لـ service_role و authenticated
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT ON public.app_settings TO anon, authenticated;

DROP POLICY IF EXISTS "app_settings_public_read" ON public.app_settings;
CREATE POLICY "app_settings_public_read" ON public.app_settings
  FOR SELECT USING (true);
