# ACADEMY SYSTEM
منصة إدارة أكاديمية الشرطة لسيرفر FiveM.

## المتطلبات
- Node.js 20+
- PostgreSQL 15+
- Discord Application مع OAuth2 Redirect URL

## التشغيل
1. انسخ `.env.example` إلى `.env` داخل `server` واملأ القيم.
2. أنشئ قاعدة بيانات PostgreSQL باسم `academy_system`.
3. من مجلد `server`:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run dev
   ```
4. من مجلد `client`:
   ```bash
   npm install
   npm run dev
   ```
5. افتح `http://localhost:5173`.

## Discord OAuth2
أضف رابط إعادة التوجيه التالي في Discord Developer Portal:
`http://localhost:4000/auth/discord/callback`

فعّل OAuth2 scopes: `identify`, `guilds`.
ضع `DISCORD_GUILD_ID` و `DISCORD_CLIENT_ID` و `DISCORD_CLIENT_SECRET` في ملف البيئة.

## ملاحظات مهمة
- أول حساب يدخل لا يحصل تلقائياً على Director. عيّن أول مدير يدوياً في قاعدة البيانات بعد أول تسجيل دخول، ثم غيّر `role` إلى `DIRECTOR`.
- لا ترفع ملفات `.env` إلى Git.
- استخدم HTTPS وقيماً قوية لـ `SESSION_SECRET` عند النشر.
- هذا إصدار تأسيسي قابل للتطوير؛ قبل الإنتاج يلزم إعداد Discord role mapping، النسخ الاحتياطي، مراقبة الأخطاء، واختبارات أمنية وتشغيلية.


## نشر تجريبي على Render (خدمة واحدة)
- اجعل Root Directory هو `ACADEMY-SYSTEM` إذا كان المستودع يحتوي المجلد بهذا الاسم في الجذر.
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- أضف متغيرات البيئة: `DATABASE_URL`, `SESSION_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_GUILD_ID`, `DISCORD_CALLBACK_URL`.
- `DISCORD_CALLBACK_URL` يجب أن يكون `https://YOUR-SERVICE.onrender.com/auth/discord/callback`، و`CLIENT_URL` نفس عنوان الموقع `https://YOUR-SERVICE.onrender.com`.
- هذا إعداد تجريبي أولي؛ لا تستخدمه لبيانات حقيقية أو إنتاج حساس قبل تقوية تخزين الجلسات، الصلاحيات، والنسخ الاحتياطي.
