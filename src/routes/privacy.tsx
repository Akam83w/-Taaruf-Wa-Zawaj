import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/privacy')({ component: PrivacyPage })

function PrivacyPage() {
  return <main dir="rtl" className="mx-auto max-w-2xl space-y-5 px-4 py-8 text-foreground">
    <Button asChild variant="ghost"><Link to="/">العودة للرئيسية</Link></Button>
    <h1 className="text-3xl font-extrabold">سياسة الخصوصية</h1>
    <p className="text-sm text-muted-foreground">آخر تحديث: 3 كانون الأول 2026</p>
    <section className="space-y-3 leading-8">
      <h2 className="text-xl font-bold">1. البيانات التي نجمعها</h2><p>قد نعالج البريد الإلكتروني وبيانات الملف الشخصي وتفضيلات البحث والإعجابات والمحادثات والبلاغات وبيانات الاشتراك، إضافة إلى وثائق التحقق التي تختار إرسالها.</p>
      <h2 className="text-xl font-bold">2. كيفية الاستخدام</h2><p>نستخدم البيانات لتشغيل الحساب، وعرض الترشيحات، وتمكين المحادثات، ومنع الإساءة والاحتيال، ومراجعة البلاغات والتحقق من العمر والهوية، وتقديم الدعم.</p>
      <h2 className="text-xl font-bold">3. ظهور الملف</h2><p>تظهر للأعضاء الآخرين المعلومات التي تختار إتاحتها في إعدادات الخصوصية. لا يظهر البريد الإلكتروني أو وثائق الهوية في ملفك العام.</p>
      <h2 className="text-xl font-bold">4. وثائق الهوية</h2><p>تُخزّن وثائق التحقق في مساحة خاصة غير عامة، ويقتصر الوصول إليها على صاحب الحساب والمشرفين المخولين لأغراض المراجعة. لا ترفع وثيقة إلا إذا كنت موافقاً على استخدامها لهذا الغرض.</p>
      <h2 className="text-xl font-bold">5. المشاركة والأمان</h2><p>لا نبيع بياناتك الشخصية. قد تتم معالجة البيانات لدى مزودي الاستضافة وقاعدة البيانات والبريد اللازمين لتشغيل الخدمة، أو الإفصاح عنها عند وجود التزام قانوني أو ضرورة أمنية.</p>
      <h2 className="text-xl font-bold">6. الاحتفاظ والحذف</h2><p>تُحتفظ البيانات ما دامت لازمة لتقديم الخدمة وحماية الأعضاء والامتثال للالتزامات. يمكنك طلب حذف حسابك من الإعدادات؛ وقد تبقى سجلات محدودة عند وجود التزام قانوني أو أمني.</p>
      <h2 className="text-xl font-bold">7. حقوقك</h2><p>يمكنك تعديل بيانات ملفك، والتحكم بما يظهر للآخرين، وطلب حذف الحساب. تواصل مع إدارة التطبيق بشأن أي استفسار متعلق بالخصوصية.</p>
    </section>
    <Link to="/terms" className="text-primary underline">شروط الاستخدام</Link>
  </main>
}
