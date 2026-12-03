# نصيب — تطبيق تعارف وزواج

تطبيق عربي للتعارف الجاد والزواج داخل العراق، مع ملفات شخصية، ترشيحات توافق، محادثات باشتراك، حظر وإبلاغ، ولوحة إدارة.

## التقنيات
- React + TanStack Start + Vite
- Supabase Auth (بريد إلكتروني وكلمة مرور؛ تأكيد البريد معطّل مؤقتاً للاختبار)
- Supabase Postgres مع Row Level Security
- Supabase Storage للصور الخاصة
- GitHub لإدارة الكود والتغييرات

## إعداد Supabase
1. استخدم مشروع Supabase: `ndszrtfijxxrhdzmskzs`.
2. هذا المستودع متصل بقاعدة المشروع الحالية. ملفات `supabase/migrations` هنا توثّق تغييرات ربط التطبيق بـ Supabase، وليست بديلاً عن مخطط قاعدة المشروع الأساسي الموجود مسبقاً.
3. من Authentication > Providers تأكد من تفعيل Email.
4. للاختبار المؤقت فقط: من Authentication > Sign In / Providers > Email أوقف Confirm email واحفظ. بهذا يتم إنشاء الحساب والدخول مباشرة دون إرسال بريد. قبل الإطلاق العام أعد تفعيل تأكيد البريد وربط مزود SMTP.
5. احتفظ بحاويات التخزين `profile-photos` و`verification-documents` و`payment-receipts` خاصة؛ لا تجعلها عامة.
6. بعد تسجيل حساب المالك والتحقق من البريد، نفّذ الملف `supabase/admin_bootstrap.sql` بعد استبدال البريد التجريبي ببريد الحساب الحقيقي؛ لا تمنح دور الإدارة من واجهة المستخدم.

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
الدفع عبر QR الخاص بـ SuperQi. يرسل المستخدم اسم صاحب التحويل ورقم العملية، ويمكنه إرفاق صورة أو PDF للوصل. يراجع المشرف الطلب والملف المرفق، ثم يعتمد الدفع يدوياً. إرسال الطلب لا يفعّل الاشتراك تلقائياً.

## النشر
انشر تطبيق TanStack Start على استضافة تدعم Node.js/SSR، واضبط متغيري البيئة `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` في إعدادات بيئة الإنتاج. أضف نطاق النشر إلى قائمة Redirect URLs في Supabase Auth.
