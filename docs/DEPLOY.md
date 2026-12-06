# خطة النشر (بعد الموافقة على Render+Neon)
**Deploy runbook — internal**

1. **مستودع الخادم**: إنشاء مستودع عام `yusuflive/yusuf-live-admin` من واجهة GitHub (كـ wedding3-a11y)، ورفع ملفات `~/yl/admin-api`: server.js, store.js, validate.js, package.json, test.js, README. لا أسرار في المستودع.
2. **Neon**: مشروع جديد `yusuf-live-admin` على حساب Neon الموجود؛ نسخ DATABASE_URL ( pooled connection string).
3. **Render**: Web Service جديد من المستودع: build `npm install`، start `node server.js`. متغيرات البيئة:
   - `DATABASE_URL` = سلسلة Neon
   - `SESSION_SECRET` = عشوائي 64 حرفاً (يُولَّد محلياً، يُلصق في Render فقط)
   - `ALLOWED_ORIGINS` = `https://yusuflive.github.io`
   - `SITE_URL` = `https://yusuflive.github.io`
   - `ADMIN_BOOTSTRAP_USER` = اسم المشرف الأول
   - `ADMIN_BOOTSTRAP_PASSWORD` = كلمة مؤقتة تُجمع برابط قبو (تُغيَّر إجبارياً عند أول دخول)
4. **تصحيح الرابط النائب**: الرابط الفعلي للخدمة يحل محل `yusuf-live-admin.onrender.com` في `admin/config.js` و`config/admin-api.txt`.
5. **نشر ملفات الموقع** عبر محرر GitHub (wedding3-a11y) على `yusuflive/yusuflive.github.io`:
   - جديدة: `yl-runtime.js`, `config/yl-config.js`, `config/yl-config.json`, `config/admin-api.txt`, `admin/*` (index.html, admin.css, admin.js, config.js), `scripts/pull_admin_config.py`, `docs/*`
   - معدلة: `index.html` (سكربتان + bump app.js)، `app.js` (~11 سطراً), `egypt-tv/index.html` (سكربتان + v4), `egypt-tv/egypt-tv.js` (خطاف YLC), `arab-youtube/index.html` (سكربتان), `.github/workflows/yt-sync.yml` (خطوة السحب + التسجيل)
6. **التحقق الحي**: `/public/config.json` يعمل، دخول Super Admin وتغيير كلمة المرور، تعديل تجريبي → معاينة → نشر → تأكيد وصوله للموقع خلال ساعة تقريبًا أو بعد الضغط على Run workflow، ثم التراجع عنه.
7. **التوثيق النهائي للوالد**: جدول المربوط/غير المربوط، بيانات الدخول عبر رابط القبو، دليل الاستخدام.
