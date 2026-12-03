import { Link, createFileRoute } from '@tanstack/react-router'
import { canonicalUrl } from '../lib/canonical-url'
import siteMetadata from '../metadata.json'
import { Button } from '@/components/ui/button'

const homepageMeta = siteMetadata['/']

export const Route = createFileRoute('/')({
  head: () => {
    const canonical = canonicalUrl('/')

    return {
      meta: [
        { title: homepageMeta.title },
        { name: 'description', content: homepageMeta.description },
      ],
      links: canonical ? [{ rel: 'canonical', href: canonical }] : [],
    }
  },
  component: Landing,
})

const steps = [
  { title: 'سجّل بإيميلك', text: 'أنشئ حسابك أو ادخل بكلمة المرور.' },
  { title: 'اكتب ملفك ومواصفاتك', text: 'العمر والمدينة والدراسة والاهتمامات وهدفك: زواج أو تعارف.' },
  { title: 'شوف ترشيحاتك مجاناً', text: 'أشخاص حقيقيون مرتبون حسب نسبة التوافق.' },
  { title: 'ابدأ المحادثة', text: 'المحادثة بالاشتراك، وتدفع عبر كي كارد.' },
]

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <span className="text-xl font-extrabold text-primary">نصيب</span>
          <Button asChild size="sm">
            <Link to="/app">دخول</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-8 px-4 py-8">
        <section className="space-y-4 text-center">
          <h1 className="text-3xl font-extrabold leading-snug">
            تعارف وزواج بجدية، داخل العراق
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            ترشيحات حسب العمر والمدينة والاهتمامات، ومحادثة تحت إدارتك مع حظر وإبلاغ لحمايتك.
          </p>
          <Button asChild size="lg" className="w-full text-base">
            <Link to="/app">ابدأ مجاناً</Link>
          </Button>
        </section>

        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <p className="font-bold">{s.title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <section className="space-y-2 rounded-xl bg-secondary p-4 text-sm leading-relaxed text-secondary-foreground">
          <p className="font-bold">شروط أساسية</p>
          <ul className="list-disc space-y-1 pr-5">
            <li>الخدمة للمقيمين في العراق فقط، وللأعمار 18 سنة فأكثر.</li>
            <li>أي حساب مخالف أو مسيء يُوقف.</li>
            <li>لا تشارك رقم هاتفك أو مالك مع أحد قبل ما تتأكد منه.</li>
          </ul>
        </section>
      </main>
    </div>
  )
}
