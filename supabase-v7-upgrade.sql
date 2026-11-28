-- =====================================================================
-- Mizan AI App v7 Upgrade Migration (Notifications, Offers & Targeted Ads)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. جدول الإشعارات والعروض والإعلانات الموجهة من الإدارة
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'notification' CHECK (type IN ('notification', 'offer', 'ad')),
  target_scope text NOT NULL DEFAULT 'all' CHECK (target_scope IN ('all', 'free', 'plus', 'user')),
  target_user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_label text DEFAULT '',
  action_tab text DEFAULT '',
  promo_code text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. إضافة إعدادات إضافية في app_settings للتحكم الكامل من الإدارة
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS referrals_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS live_rates_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_new_signups boolean NOT NULL DEFAULT true;

-- 3. الصلاحيات و RLS
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT ON public.user_notifications TO authenticated;

DROP POLICY IF EXISTS "notifications_read_policy" ON public.user_notifications;
CREATE POLICY "notifications_read_policy" ON public.user_notifications
  FOR SELECT USING (
    is_active = true AND (
      target_scope IN ('all', 'free', 'plus')
      OR target_user_id = auth.uid()
    )
  );
