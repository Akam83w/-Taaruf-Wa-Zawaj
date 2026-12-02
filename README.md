# نصيب — تطبيق تعارف وزواج

تطبيق عربي للتعارف الجاد والزواج داخل العراق، مع ملفات شخصية، ترشيحات توافق، محادثات باشتراك، حظر وإبلاغ، ولوحة إدارة.

## التقنيات
- React + TanStack Start + Vite
- Supabase Auth (رمز تحقق عبر البريد الإلكتروني)
- Supabase Postgres مع Row Level Security
- Supabase Storage للصور الخاصة
- GitHub لإدارة الكود والتغييرات

## إعداد Supabase
1. استخدم مشروع Supabase: `ndszrtfijxxrhdzmskzs`.
2. هذا المستودع متصل بقاعدة المشروع الحالية. ملفات `supabase/migrations` هنا توثّق تغييرات ربط التطبيق بـ Supabase، وليست بديلاً عن مخطط قاعدة المشروع الأساسي الموجود مسبقاً.
3. من Authentication > Providers تأكد من تفعيل Email.
4. اجعل قالب رسالة البريد يعرض رمز OTP باستخدام `{{ .Token }}`، واضبط طول الرمز على 6 أرقام.
5. احتفظ بحاويتي التخزين `profile-photos` و`verification-documents` خاصتين؛ لا تجعلها عامة.
6. عيّن دور حساب الإدارة إلى `admin` من خلال SQL Editor بعد تسجيل الحساب والتحقق من البريد، ولا تمنح الدور من واجهة المستخدم.

## إعداد التطبيق
انسخ `.env.example` إلى `.env.local`، ثم ضع رابط Supabase ومفتاح Publishable الخاص بالمشروع. المفتاح Publishable مسموح في الواجهة؛ لا تضع أبداً `service_role` أو Secret key في متغير يبدأ بـ `VITE_`.

## التشغيل
```bash
npm install
npm run dev
```

## البناء والاختبارات
```bash
npm run build
npm test
```

## الدفع
الدفع عبر QR الخاص بـ SuperQi. يرسل المستخدم اسم صاحب التحويل ورقم العملية، ثم يراجع المشرف التحويل ويعتمد الدفع يدوياً. إرسال الطلب لا يفعّل الاشتراك تلقائياً.

## النشر
انشر تطبيق TanStack Start على استضافة تدعم Node.js/SSR، واضبط متغيري البيئة `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` في إعدادات بيئة الإنتاج. أضف نطاق النشر إلى قائمة Redirect URLs في Supabase Auth.
