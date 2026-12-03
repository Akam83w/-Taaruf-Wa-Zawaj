import { Link, createFileRoute } from '@tanstack/react-router'
import { canonicalUrl } from '../lib/canonical-url'
import siteMetadata from '../metadata.json'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'
import { LanguageSwitcher } from '@/components/language-switcher'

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

function Landing() {\n  const { t } = useLanguage()
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <span className="text-xl font-extrabold text-primary">نصيب</span>
          <Button asChild size="sm">
            <Link to="/app">{t('signIn')}</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-8 px-4 py-8">
        <section className="space-y-4 text-center">
          <h1 className="text-3xl font-extrabold leading-snug">
            {t('homeHero')}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {t('homeText')}
          </p>
          <Button asChild size="lg" className="w-full text-base">
            <Link to="/app">{t('startFree')}</Link>
          </Button>
        </section>

        <ol className="space-y-3">
          {stepKeys.map(([titleKey, textKey], i) => (
            <li
              key={titleKey}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <p className="font-bold">{t(titleKey)}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
              </div>
            </li>
          ))}
        </ol>

        <section className="space-y-2 rounded-xl bg-secondary p-4 text-sm leading-relaxed text-secondary-foreground">
          <p className="font-bold">{t('rules')}</p>
          <ul className="list-disc space-y-1 pr-5">
            <li>{t('rule1')}</li>
            <li>{t('rule2')}</li>
            <li>{t('rule3')}</li>
          </ul>
        </section>
      </main>
    </div>
  )
}
