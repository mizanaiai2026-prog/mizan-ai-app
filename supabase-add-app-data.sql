-- شغّل هذا السطر مرة واحدة في Supabase -> SQL Editor
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS app_data jsonb NOT NULL DEFAULT '{}'::jsonb;
