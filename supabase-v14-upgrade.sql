-- =====================================================================
-- Mizan AI App v14 Upgrade Migration (Security, Avatar, Instant Sync, Force Update)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. صورة البروفايل الحصرية لمشتركي Plus
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url text DEFAULT '';

-- 2. إعدادات التزامن الفوري والتواصل والدعم في جدول app_settings
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS config_version bigint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS support_whatsapp text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS force_sync_message text NOT NULL DEFAULT '';

-- 3. تأكيد تفعيل RLS الصارم على كل الجداول لحماية بيانات العملاء من أي وصول غير مصرح به
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manual_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- التأكد أن العميل لا يستطيع قراءة أو تعديل إلا صفّه الشخصي فقط في profiles
DROP POLICY IF EXISTS "users_read_own_profile" ON public.profiles;
CREATE POLICY "users_read_own_profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "users_update_own_profile_safe" ON public.profiles;
CREATE POLICY "users_update_own_profile_safe" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
