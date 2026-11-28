# أوامر تجهيز حزم أندرويد واستخراج ملف الـ APK

بعد رفع التحديث على GitHub ونجاح البناء في Vercel:

```powershell
npm install @capacitor/android @capacitor-community/admob @capacitor/local-notifications @capacitor/preferences
npx cap add android
npx cap sync android
npx cap open android
```

من **Android Studio**:
**Build -> Build Bundle(s) / APK(s) -> Build APK(s)**
