# ميزان AI — النسخة الكاملة لتطبيق الأندرويد (Free / Plus)

مشروع كامل وجاهز من الصفر لتطبيق **ميزان AI** على أندرويد (بواجهات موبايل RTL داكنة، باقتين `Free` بإعلانات و `Plus` بدون إعلانات + ذكاء اصطناعي Gemini 2.5 Flash، ولوحة إدارة، وتغيير كلمة المرور).

---

## 1. إعداد قاعدة البيانات (Supabase)
1. افتح **Supabase -> SQL Editor -> New Query**.
2. انسخ محتوى ملف `supabase-schema.sql` وشغّله (Run).
3. بعد تسجيل حسابك في التطبيق، شغّل الأمر التالي في SQL Editor لجعل حسابك أدمن:
```sql
UPDATE public.profiles SET role = 'admin', plan = 'plus' WHERE email = 'بريدك-هنا';
```

## 2. إعداد المتغيرات في Vercel (للسيرفر الخلفي)
أضف المتغيرات الـ 4 في **Vercel -> Settings -> Environment Variables**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

*(تأكد إن رابط مشروعك في `capacitor.config.ts` مطابق لرابط Vercel).*

## 3. تشغيل المشروع وبناء نسخة APK تجريبية للأندرويد
افتح مجلد المشروع في VS Code ونفّذ في الـ Terminal:
```powershell
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
بعد ما يفتح **Android Studio** ويخلص التحميل:
اضغط **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
