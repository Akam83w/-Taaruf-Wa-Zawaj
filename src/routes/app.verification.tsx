import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/app/verification')({ component: VerificationPage })

function VerificationPage() {
  const status = useQuery(api.identity.getMine)
  const [documentType, setDocumentType] = useState('national_id')
  const [front, setFront] = useState<File | null>(null)
  const [back, setBack] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(''); setSuccess('')
    if (!front) return setError('ارفع صورة الوجه الأمامي للوثيقة.')
    for (const file of [front, back].filter(Boolean) as File[]) {
      if (!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)) return setError('الملف يجب أن يكون JPG أو PNG أو WEBP أو PDF.')
      if (file.size > 10 * 1024 * 1024) return setError('الحد الأقصى لحجم كل ملف 10 ميغابايت.')
    }
    setBusy(true)
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) throw new Error('سجّل الدخول أولاً.')
      const ext = (file: File) => file.name.split('.').pop()?.toLowerCase() || 'bin'
      const frontPath = `${auth.user.id}/${crypto.randomUUID()}-front.${ext(front)}`
      const { error: frontError } = await supabase.storage.from('verification-documents').upload(frontPath, front, { contentType: front.type, upsert: false })
      if (frontError) throw frontError
      let backPath: string | null = null
      if (back) {
        backPath = `${auth.user.id}/${crypto.randomUUID()}-back.${ext(back)}`
        const { error: backError } = await supabase.storage.from('verification-documents').upload(backPath, back, { contentType: back.type, upsert: false })
        if (backError) throw backError
      }
      const { error: insertError } = await supabase.from('identity_verifications').insert({
        user_id: auth.user.id, document_type: documentType, front_path: frontPath, back_path: backPath,
      })
      if (insertError) throw insertError
      setSuccess('وصلت وثائقك، وحالتها الآن قيد المراجعة.')
      setFront(null); setBack(null)
      window.dispatchEvent(new Event('supabase:refresh'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر إرسال الوثائق.')
    } finally { setBusy(false) }
  }

  if (status === undefined) return <p className="text-center">جاري التحميل...</p>
  const pending = status?.status === 'pending'
  return <section dir="rtl" className="space-y-4">
    <Button asChild variant="ghost"><Link to="/app/profile">رجوع للحساب</Link></Button>
    <h1 className="text-2xl font-extrabold">التحقق من العمر والهوية</h1>
    <p className="text-sm leading-7 text-muted-foreground">ارفع وثيقة رسمية لإثبات أن عمرك 18 سنة أو أكثر. الوثائق محفوظة في مساحة خاصة ولا تظهر للأعضاء الآخرين. يراجعها المشرف يدوياً.</p>
    {status?.status === 'approved' && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm">تم توثيق هويتك بنجاح.</p>}
    {pending && <p className="rounded-xl bg-secondary p-3 text-sm">وثيقتك قيد المراجعة منذ {new Date(status.created_at).toLocaleDateString('ar-IQ')}.</p>}
    {status?.status === 'rejected' && <p className="rounded-xl bg-destructive/10 p-3 text-sm">لم تتم الموافقة على الوثيقة. السبب: {status.admin_note || 'يرجى رفع وثيقة واضحة وصحيحة.'}</p>}
    {!pending && status?.status !== 'approved' && <form onSubmit={(e) => void submit(e)} className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <label className="block space-y-2 text-sm font-medium">نوع الوثيقة
        <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3">
          <option value="national_id">البطاقة الوطنية</option><option value="passport">جواز السفر</option><option value="other">وثيقة رسمية أخرى</option>
        </select>
      </label>
      <label className="block space-y-2 text-sm font-medium">الوجه الأمامي (إلزامي)
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFront(e.target.files?.[0] || null)} className="block w-full text-sm" />
      </label>
      <label className="block space-y-2 text-sm font-medium">الوجه الخلفي (اختياري)
        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setBack(e.target.files?.[0] || null)} className="block w-full text-sm" />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {success && <p role="status" className="text-sm text-emerald-700">{success}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'جارٍ الإرسال...' : 'إرسال للمراجعة'}</Button>
    </form>}
    <p className="text-xs leading-6 text-muted-foreground">لا ترفع وثيقة شخص آخر. التوثيق لا يتم تلقائياً بمجرد رفع الملف؛ لا يظهر شارة التوثيق إلا بعد موافقة المشرف.</p>
  </section>
}
