-- =====================================================================
-- Mizan AI App v16 Upgrade Migration
-- (Google Play Auto-Billing + Protected Admin Plan Grant + Redesign 2.0 Settings & Audit Log)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. تمييز مصدر الباقة لحماية الباقات الممنوحة يدوياً من الإدارة من الإلغاء عند مزامنة Google Play
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan_source text NOT NULL DEFAULT 'free';

-- 2. استكمال أعمدة سجل المدفوعات وتفعيلات Google Play والمنح الإداري
ALTER TABLE public.manual_payments
  ADD COLUMN IF NOT EXISTS billing_cycle text DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS purchase_token text DEFAULT '',
  ADD COLUMN IF NOT EXISTS product_id text DEFAULT '',
  ADD COLUMN IF NOT EXISTS admin_note text DEFAULT '';

-- 3. استكمال أعمدة إعدادات الإدارة المتقدمة (AdMob + سياسة الخصوصية الإلزامية + الاشتراكات الجاهزة)
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS ads_banner_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ads_banner_placement text NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS ads_interstitial_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ads_interstitial_interval_min integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS admob_banner_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS admob_interstitial_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS privacy_policy_text text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS privacy_policy_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS subscription_presets jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 4. جدول سجل عمليات الإدارة والأمان (Admin Audit Log)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email text NOT NULL DEFAULT '',
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
