-- =====================================================================
-- Mizan AI App v15 Upgrade Migration (Feature Flags + Device Push Notifications)
-- شغّل هذا الملف مرة واحدة في Supabase -> SQL Editor -> New Query -> Run
-- =====================================================================

-- 1. إضافة عمود التحكم الشامل في كل ميزات التطبيق (Feature Flags)
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS feature_flags jsonb NOT NULL DEFAULT '{
    "ai_advisor": true,
    "receipt_ocr": true,
    "voice_entry": true,
    "wallets": true,
    "debts_split": true,
    "obligations": true,
    "savings_zakat": true,
    "tools_gameya": true,
    "simulator": true,
    "monthly_wrapped": true,
    "pdf_export": true,
    "custom_avatar": true,
    "quick_presets": true
  }'::jsonb;

-- 2. إضافة خيار إرسال الإشعار كإشعار فوري على شاشة الهاتف (OS Push Notification)
ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS push_to_device boolean NOT NULL DEFAULT true;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
