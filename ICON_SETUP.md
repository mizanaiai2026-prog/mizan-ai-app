# تركيب أيقونة تطبيق ميزان AI على الأندرويد

1. احفظ صورة الأيقونة اللي صممتهالك باسم `icon.png` داخل مجلد جديد في مشروعك اسمه `assets` (يعني المسار: `assets/icon.png`).
2. في ملف `.github/workflows/build-apk.yml` قبل خطوة `Build Debug APK`، تقدر تضيف الخطوة دي لتوليد كل مقاسات الأيقونة تلقائياً في أندرويد:

```yaml
      - name: Generate Android App Icons
        run: npx @capacitor/assets generate --android
```
