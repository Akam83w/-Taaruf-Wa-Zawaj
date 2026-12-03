import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const Route = createFileRoute('/reset-password')({ component: ResetPasswordPage })

function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(''); setMessage('')
    if (password.length < 8) return setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.')
    if (password !== confirm) return setError('كلمتا المرور غير متطابقتين.')
    setBusy(true)
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) throw new Error('انتهت صلاحية رابط الاستعادة. اطلب رابطاً جديداً.')
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setMessage('تم تغيير كلمة المرور. يمكنك الدخول الآن.')
      await supabase.auth.signOut()
      setTimeout(() => void navigate({ to: '/app' }), 900)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تغيير كلمة المرور.')
    } finally { setBusy(false) }
  }

  return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-background px-4">
    <form onSubmit={(e) => void submit(e)} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6">
      <h1 className="text-xl font-extrabold">تعيين كلمة مرور جديدة</h1>
      <Input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="كلمة المرور الجديدة" autoComplete="new-password" />
      <Input type="password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="تأكيد كلمة المرور" autoComplete="new-password" />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور'}</Button>
      <Link to="/app" className="block text-center text-sm underline">العودة لتسجيل الدخول</Link>
    </form>
  </main>
}
