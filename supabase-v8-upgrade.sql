-- =====================================================================
-- Mizan AI App v8 Upgrade Migration (Popup Design Notifications + Extra Admin Settings)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. تطوير جدول الإشعارات والعروض لدعم الشريط الصغير أو الإشعار العائم + صورة التصميم + زر الإجراء
ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS display_style text NOT NULL DEFAULT 'banner',
  ADD COLUMN IF NOT EXISTS image_url text DEFAULT '',
  ADD COLUMN IF NOT EXISTS cta_label text DEFAULT '',
  ADD COLUMN IF NOT EXISTS cta_url text DEFAULT '';

ALTER TABLE public.user_notifications DROP CONSTRAINT IF EXISTS user_notifications_display_style_check;
ALTER TABLE public.user_notifications
  ADD CONSTRAINT user_notifications_display_style_check CHECK (display_style IN ('banner', 'popup'));

-- 2. إعدادات إضافية متقدمة في لوحة الإدارة
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS referral_reward_days integer NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS force_update_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS force_update_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS default_currency text NOT NULL DEFAULT 'EGP',
  ADD COLUMN IF NOT EXISTS privacy_policy_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS terms_url text NOT NULL DEFAULT '';

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
