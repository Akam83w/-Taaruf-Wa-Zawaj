import { useState } from 'react'
import { useAuthActions } from '@/lib/supabase-auth'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type AuthMode = 'login' | 'register'

function getAuthErrorMessage(error: unknown, mode: AuthMode) {
  const code = error instanceof Error ? error.message : ''
  if (code === 'EMAIL_ALREADY_REGISTERED') return 'هذا الإيميل مسجّل عدنا من قبل. سجّل دخولك بدل ما تسوي حساب جديد.'
  if (code === 'INVALID_CREDENTIALS') return 'الإيميل أو كلمة المرور مو صحيحة.'
  if (code === 'PASSWORD_TOO_SHORT') return 'كلمة المرور لازم تكون 8 أحرف أو أكثر.'
  if (code === 'EMAIL_CONFIRMATION_STILL_ENABLED') return 'تأكيد الإيميل بعده مفعّل في Supabase. أوقف Confirm email وجرب مرة ثانية.'
  if (code === 'EMAIL_REQUIRED') return 'اكتب الإيميل أولاً.'
  if (code === 'PASSWORD_REQUIRED') return 'اكتب كلمة المرور.'
  return mode === 'register'
    ? 'ما كدرنا ننشئ الحساب. تأكد من البيانات وجرّب مرة ثانية.'
    : 'ما كدرنا نسجّل دخولك. جرّب مرة ثانية.'
}

export function SignInForm() {
  const { signIn, signUp } = useAuthActions()
  const [mode, setMode] = useState<AuthMode>('login')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    const formData = new FormData(e.currentTarget)

    try {
      if (mode === 'register') {
        await signUp(formData)
      } else {
        await signIn(formData)
      }
      // Supabase's persisted session is observed by AppSupabaseProvider,
      // so the app opens automatically after successful authentication.
    } catch (err) {
      setError(getAuthErrorMessage(err, mode))
    } finally {
      setIsLoading(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError(null)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-border bg-card p-6">
        <div className="space-y-1 text-center">
          <p className="text-2xl font-extrabold text-primary">نصيب</p>
          <h1 className="text-lg font-bold">{mode === 'register' ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}</h1>
          <p className="text-sm text-muted-foreground">
            سجّل بإيميلك وكلمة المرور. ماكو رمز تحقق ولا رسالة بريد بهالمرحلة التجريبية.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
          <Button type="button" size="sm" variant={mode === 'login' ? 'default' : 'ghost'} onClick={() => changeMode('login')}>
            تسجيل الدخول
          </Button>
          <Button type="button" size="sm" variant={mode === 'register' ? 'default' : 'ghost'} onClick={() => changeMode('register')}>
            حساب جديد
          </Button>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="auth-email" className="text-sm font-medium">البريد الإلكتروني</label>
            <Input id="auth-email" name="email" type="email" dir="ltr" placeholder="you@example.com" required disabled={isLoading} autoComplete="email" />
          </div>
          <div className="space-y-1">
            <label htmlFor="auth-password" className="text-sm font-medium">كلمة المرور</label>
            <Input id="auth-password" name="password" type="password" dir="ltr" placeholder="8 أحرف أو أكثر" minLength={8} required disabled={isLoading} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading
              ? 'لحظة، جاري المعالجة...'
              : mode === 'register' ? 'إنشاء الحساب' : 'دخول'}
          </Button>
        </form>

        <Link to="/" className="block text-center text-sm text-muted-foreground underline">
          الرجوع للصفحة الرئيسية
        </Link>
      </div>
    </div>
  )
}
