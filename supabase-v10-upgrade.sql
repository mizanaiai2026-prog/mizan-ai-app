-- =====================================================================
-- Mizan AI App v10 Upgrade Migration
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. إضافة وقت بداية ونهاية ظهور الإعلانات والعروض المخصصة من الإدارة
ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS starts_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz NULL;

-- 2. إضافة عمود لتوثيق معاملات Google Play Billing للتفعيل التلقائي
ALTER TABLE public.manual_payments
  ADD COLUMN IF NOT EXISTS purchase_token text DEFAULT '',
  ADD COLUMN IF NOT EXISTS product_id text DEFAULT '';

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
