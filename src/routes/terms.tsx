import { Link, createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/terms')({ component: TermsPage })

function TermsPage() {
  return <main dir="rtl" className="mx-auto max-w-2xl space-y-5 px-4 py-8 text-foreground">
    <Button asChild variant="ghost"><Link to="/">العودة للرئيسية</Link></Button>
    <h1 className="text-3xl font-extrabold">شروط الاستخدام</h1>
    <p className="text-sm text-muted-foreground">آخر تحديث: 3 كانون الأول 2026</p>
    <section className="space-y-3 leading-8">
      <h2 className="text-xl font-bold">1. أهلية الاستخدام</h2><p>يُسمح بإنشاء حساب لمن بلغ 18 سنة أو أكثر. يمنع استخدام التطبيق من قبل القاصرين أو تقديم عمر أو هوية غير صحيحة.</p>
      <h2 className="text-xl font-bold">2. صحة المعلومات</h2><p>يلتزم العضو بتقديم معلومات صحيحة تخصه، وعدم انتحال شخصية أي شخص أو استخدام صور أو وثائق تخص الآخرين.</p>
      <h2 className="text-xl font-bold">3. السلوك والمراسلات</h2><p>يُمنع التحرش والتهديد والابتزاز والاحتيال وطلب الأموال والمحتوى غير القانوني أو المسيء. استخدم الحظر والإبلاغ عند الحاجة.</p>
      <h2 className="text-xl font-bold">4. التحقق والإشراف</h2><p>قد يطلب التطبيق وثائق لإثبات العمر أو الهوية. إرسال الوثائق لا يعني الموافقة التلقائية؛ تخضع للمراجعة، ويمكن تعليق الحسابات المخالفة.</p>
      <h2 className="text-xl font-bold">5. حدود الخدمة</h2><p>التطبيق وسيلة للتعارف ولا يضمن حصول زواج أو صحة كل معلومة يقدمها عضو آخر. تحقّق بنفسك من هوية الطرف الآخر واتخذ احتياطاتك قبل أي لقاء.</p>
      <h2 className="text-xl font-bold">6. الحساب والإيقاف</h2><p>يمكنك طلب حذف حسابك من إعدادات الحساب. ويجوز تقييد الحساب أو إيقافه عند مخالفة هذه الشروط أو لحماية الأعضاء.</p>
      <h2 className="text-xl font-bold">7. التعديلات والتواصل</h2><p>قد تُحدّث هذه الشروط عند الحاجة. استمرار استخدام التطبيق بعد نشر التعديلات يعني الاطلاع عليها.</p>
    </section>
    <Link to="/privacy" className="text-primary underline">سياسة الخصوصية</Link>
  </main>
}
