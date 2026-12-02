import { useState } from 'react'
import { useAuthActions } from '@convex-dev/auth/react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function SignInForm() {
  const { signIn } = useAuthActions()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    try {
      const formData = new FormData(e.currentTarget)
      setEmail(String(formData.get('email') ?? ''))
      await signIn('resend-otp', formData)
      setStep('code')
    } catch {
      setError('ما كدرنا نرسل الكود. تأكد من الإيميل وجرّب مرة ثانية.')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCodeSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    try {
      const formData = new FormData(e.currentTarget)
      await signIn('resend-otp', formData)
    } catch {
      setError('الكود غير صحيح أو انتهت صلاحيته. جرّب مرة ثانية.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-border bg-card p-6">
        <div className="space-y-1 text-center">
          <p className="text-2xl font-extrabold text-primary">نصيب</p>
          <h1 className="text-lg font-bold">
            {step === 'email' ? 'سجّل دخولك' : 'اكتب الكود'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {step === 'email'
              ? 'نرسل لك كود من 6 أرقام على إيميلك، بدون كلمة مرور.'
              : `أرسلنا الكود إلى ${email}. شيّك أيضاً مجلد الرسائل غير المرغوبة.`}
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        {step === 'email' ? (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <Input
              name="email"
              type="email"
              dir="ltr"
              placeholder="you@example.com"
              required
              disabled={isLoading}
            />
            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? 'جاري الإرسال...' : 'أرسل الكود'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <input name="email" value={email} type="hidden" readOnly />
            <Input
              name="code"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              dir="ltr"
              placeholder="000000"
              required
              disabled={isLoading}
              className="text-center text-lg tracking-widest"
            />
            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? 'جاري التحقق...' : 'تأكيد'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              disabled={isLoading}
              onClick={() => {
                setStep('email')
                setError(null)
              }}
            >
              استخدام إيميل آخر
            </Button>
          </form>
        )}

        <Link to="/" className="block text-center text-sm text-muted-foreground underline">
          الرجوع للصفحة الرئيسية
        </Link>
      </div>
    </div>
  )
}
