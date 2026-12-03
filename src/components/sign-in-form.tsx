import { useEffect, useRef, useState } from 'react'
import { useAuthActions } from '@/lib/supabase-auth'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLanguage } from '@/lib/i18n'
import { LanguageSwitcher } from '@/components/language-switcher'
import { supabase } from '@/lib/supabase'

type AuthMode = 'login' | 'register' | 'forgot'
declare global { interface Window { turnstile?: { render: (element: HTMLElement, options: Record<string, unknown>) => string; reset: (id?: string) => void } } }

function getAuthErrorMessage(error: unknown, mode: AuthMode) {
  const code = error instanceof Error ? error.message : ''
  if (code === 'EMAIL_ALREADY_REGISTERED') return 'هذا الإيميل مسجّل عدنا من قبل. سجّل دخولك بدل ما تسوي حساب جديد.'
  if (code === 'INVALID_CREDENTIALS') return 'الإيميل أو كلمة المرور مو صحيحة.'
  if (code === 'PASSWORD_TOO_SHORT') return 'كلمة المرور لازم تكون 8 أحرف أو أكثر.'
  if (code === 'EMAIL_REQUIRED') return 'اكتب الإيميل أولاً.'
  if (code === 'TERMS_REQUIRED') return 'لازم توافق على شروط الاستخدام وسياسة الخصوصية.'
  if (code === 'PASSWORD_REQUIRED') return 'اكتب كلمة المرور.'
  if (code === 'CAPTCHA_REQUIRED') return 'أكمل اختبار الحماية أولاً.'
  if (code === 'CAPTCHA_NOT_CONFIGURED') return 'التسجيل متوقف مؤقتاً حتى تفعيل حماية البوتات.'
  if (code === 'BOT_DETECTED' || code === 'TOO_FAST') return 'تعذر إكمال الطلب. حاول مرة ثانية.'
  return mode === 'register'
    ? 'ما كدرنا ننشئ الحساب. تأكد من البيانات وجرّب مرة ثانية.'
    : 'ما كدرنا نسجّل دخولك. جرّب مرة ثانية.'
}

export function SignInForm() {
  const { t } = useLanguage()
  const { signIn, signUp } = useAuthActions()
  const [mode, setMode] = useState<AuthMode>('login')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [captchaToken, setCaptchaToken] = useState('')
  const captchaRef = useRef<HTMLDivElement>(null)
  const captchaWidget = useRef<string | null>(null)
  const startedAt = useRef(Date.now())
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

  useEffect(() => {
    if (!siteKey || !captchaRef.current) return
    const render = () => {
      if (!captchaRef.current || !window.turnstile || captchaWidget.current) return
      captchaWidget.current = window.turnstile.render(captchaRef.current, {
        sitekey: siteKey,
        callback: (token: string) => setCaptchaToken(token),
        'expired-callback': () => setCaptchaToken(''),
        'error-callback': () => setCaptchaToken(''),
      })
    }
    if (window.turnstile) render()
    else {
      let script = document.querySelector<HTMLScriptElement>('script[data-turnstile]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true; script.defer = true; script.dataset.turnstile = 'true'
        document.head.appendChild(script)
      }
      script.addEventListener('load', render)
      return () => script?.removeEventListener('load', render)
    }
  }, [siteKey]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setIsLoading(true)
    const formData = new FormData(e.currentTarget)

    try {
      if (String(formData.get('website') ?? '').trim()) throw new Error('BOT_DETECTED')
      if (Date.now() - startedAt.current < 2500) throw new Error('TOO_FAST')
      if (mode === 'register' && !siteKey) throw new Error('CAPTCHA_NOT_CONFIGURED')
      if (siteKey && !captchaToken) throw new Error('CAPTCHA_REQUIRED')
      if (mode === 'register') {
        const result = await signUp(formData, captchaToken || undefined)
        if (result?.requiresEmailConfirmation) setSuccess('أنشأنا الحساب. افتح بريدك الإلكتروني واضغط رابط التأكيد حتى تقدر تسجّل الدخول.')
      } else if (mode === 'forgot') {
        const email = String(formData.get('email') ?? '').trim().toLowerCase()
        if (!email) throw new Error('EMAIL_REQUIRED')
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
          captchaToken: captchaToken || undefined,
        })
        if (error) throw error
        setSuccess('إذا كان البريد مسجلاً، ستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور.')
      } else {
        await signIn(formData, captchaToken || undefined)
      }
      // Supabase's persisted session is observed by AppSupabaseProvider,
      // so the app opens automatically after successful authentication.
    } catch (err) {
      setError(getAuthErrorMessage(err, mode))
    } finally {
      setIsLoading(false)
      setCaptchaToken('')
      if (captchaWidget.current && window.turnstile) window.turnstile.reset(captchaWidget.current)
      startedAt.current = Date.now()
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError(null)
    setSuccess(null)
    setCaptchaToken('')
    if (captchaWidget.current && window.turnstile) window.turnstile.reset(captchaWidget.current)
    startedAt.current = Date.now()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-border bg-card p-6">
        <div className="flex justify-end"><LanguageSwitcher compact /></div>
        <div className="space-y-1 text-center">
          <p className="text-2xl font-extrabold text-primary">نصيب</p>
          <h1 className="text-lg font-bold">{mode === 'register' ? t('register') : mode === 'forgot' ? 'استعادة كلمة المرور' : t('signIn')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('loginIntro')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
          <Button type="button" size="sm" variant={mode === 'login' ? 'default' : 'ghost'} onClick={() => changeMode('login')}>
            {t('signIn')}
          </Button>
          <Button type="button" size="sm" variant={mode === 'register' ? 'default' : 'ghost'} onClick={() => changeMode('register')}>
            {t('newAccount')}
          </Button>
        </div>

        {success && <p role="status" className="rounded-xl bg-secondary p-3 text-sm">{success}</p>}
        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <div className="space-y-1">
            <label htmlFor="auth-email" className="text-sm font-medium">{t('email')}</label>
            <Input id="auth-email" name="email" type="email" dir="ltr" placeholder="you@example.com" required disabled={isLoading} autoComplete="email" />
          </div>
          {mode !== 'forgot' && <div className="space-y-1">
            <label htmlFor="auth-password" className="text-sm font-medium">{t('password')}</label>
            <Input id="auth-password" name="password" type="password" dir="ltr" placeholder={t('passwordHint')} minLength={8} required disabled={isLoading} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
          </div>}
          {siteKey && <div ref={captchaRef} className="flex justify-center" />}
          {mode === 'register' && !siteKey && <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800">التسجيل الجديد متوقف لحين إعداد Cloudflare Turnstile وتفعيل CAPTCHA في Supabase.</p>}
          {mode === 'register' && <label className="flex items-start gap-2 text-xs leading-relaxed">
            <input type="checkbox" name="termsAccepted" value="true" required className="mt-1" />
            <span>أوافق على <Link to="/terms" className="text-primary underline">شروط الاستخدام</Link> و<Link to="/privacy" className="text-primary underline">سياسة الخصوصية</Link>.</span>
          </label>}
          <Button type="submit" size="lg" className="w-full" disabled={isLoading || (!!siteKey && !captchaToken)}>
            {isLoading
              ? t('wait')
              : mode === 'register' ? t('register') : mode === 'forgot' ? 'إرسال رابط الاستعادة' : t('enter')}
          </Button>
        </form>
        {mode === 'login' && <button type="button" className="w-full text-center text-sm text-primary underline" onClick={() => changeMode('forgot')}>نسيت كلمة المرور؟</button>}
        {mode === 'forgot' && <button type="button" className="w-full text-center text-sm text-primary underline" onClick={() => changeMode('login')}>العودة لتسجيل الدخول</button>}

        <Link to="/" className="block text-center text-sm text-muted-foreground underline">
          {t('home')}
        </Link>
      </div>
    </div>
  )
}
