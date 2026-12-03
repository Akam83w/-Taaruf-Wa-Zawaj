import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/app/verification')({ component: VerificationPage })

function DocumentUpload({
  title,
  hint,
  file,
  required,
  onChange,
}: {
  title: string
  hint: string
  file: File | null
  required?: boolean
  onChange: (file: File | null) => void
}) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <div className="space-y-2">
      <span className="text-sm font-semibold">{title} {required && <span className="text-destructive">*</span>}</span>
      <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/[0.03] p-4 text-center transition-colors hover:border-primary hover:bg-primary/[0.06]">
        {preview ? (
          <img src={preview} alt={title} className="max-h-48 w-full rounded-xl object-contain" />
        ) : file ? (
          <div className="flex size-16 items-center justify-center rounded-2xl bg-secondary text-3xl" aria-hidden="true">📄</div>
        ) : (
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-3xl text-primary" aria-hidden="true">＋</div>
        )}
        <span className="text-sm font-bold">{file ? 'تغيير الملف' : 'اضغط هنا لاختيار صورة الوثيقة'}</span>
        <span className="max-w-xs break-all text-xs text-muted-foreground">{file ? file.name : hint}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(event) => onChange(event.currentTarget.files?.[0] || null)}
        />
      </label>
      {file && (
        <button type="button" className="text-xs font-semibold text-destructive underline" onClick={() => onChange(null)}>
          إزالة الملف
        </button>
      )}
    </div>
  )
}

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
    if (!front) return setError(documentType === 'passport' ? 'ارفع صورة صفحة المعلومات في جواز السفر.' : 'ارفع صورة الوجه الأمامي للوثيقة.')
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
    <p className="text-sm leading-7 text-muted-foreground">التوثيق اختياري تماماً. تگدر تدخل وتستخدم نصيب بدون رفع هوية، ورفع الوثيقة يساعد على زيادة الثقة والمصداقية بين الأعضاء.</p>
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="font-bold">خصوصيتك أولاً</p>
      <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm leading-6 text-muted-foreground">
        <li>تگدر تخلي اسم مستعار يظهر للأعضاء؛ مو مطلوب اسمك الحقيقي بملفك العام.</li>
        <li>الاسم الموجود بالوثيقة يُستخدم لمراجعة الهوية والعمر فقط، وما ينعرض للأعضاء.</li>
        <li>الوثائق محفوظة بمساحة خاصة ويشوفها المشرف المخوّل للمراجعة فقط.</li>
      </ul>
    </div>
    {status?.status === 'approved' && <p className="rounded-xl bg-emerald-500/10 p-3 text-sm">تم توثيق هويتك بنجاح.</p>}
    {pending && <p className="rounded-xl bg-secondary p-3 text-sm">وثيقتك قيد المراجعة منذ {new Date(status.created_at).toLocaleDateString('ar-IQ')}.</p>}
    {status?.status === 'rejected' && <p className="rounded-xl bg-destructive/10 p-3 text-sm">لم تتم الموافقة على الوثيقة. السبب: {status.admin_note || 'يرجى رفع وثيقة واضحة وصحيحة.'}</p>}
    {!pending && status?.status !== 'approved' && <form onSubmit={(e) => void submit(e)} className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <label className="block space-y-2 text-sm font-medium">نوع الوثيقة
        <select value={documentType} onChange={(e) => { setDocumentType(e.target.value); setFront(null); setBack(null) }} className="h-11 w-full rounded-lg border border-input bg-background px-3">
          <option value="national_id">البطاقة الوطنية</option>
          <option value="passport">جواز السفر</option>
        </select>
      </label>
      <DocumentUpload
        title={documentType === 'passport' ? 'صفحة المعلومات في جواز السفر' : 'الوجه الأمامي للبطاقة الوطنية'}
        hint={documentType === 'passport' ? 'اختار صورة الصفحة التي تحتوي صورتك وبياناتك' : 'اختار صورة واضحة للوجه الأمامي'}
        file={front}
        required
        onChange={setFront}
      />
      <DocumentUpload
        title={documentType === 'passport' ? 'صفحة إضافية (اختياري)' : 'الوجه الخلفي (اختياري)'}
        hint="تگدر ترفع صورة إضافية إذا احتاجت المراجعة"
        file={back}
        onChange={setBack}
      />
      <p className="text-xs leading-6 text-muted-foreground">الصيغ المقبولة: JPG أو PNG أو WEBP أو PDF، وبحد أقصى 10 ميغابايت لكل ملف.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {success && <p role="status" className="text-sm text-emerald-700">{success}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'جارٍ الإرسال...' : 'إرسال للمراجعة'}</Button>
    </form>}
    <p className="text-xs leading-6 text-muted-foreground">لا ترفع وثيقة شخص آخر. التوثيق لا يتم تلقائياً بمجرد رفع الملف؛ لا تظهر شارة التوثيق إلا بعد موافقة المشرف. عدم التوثيق لا يمنعك من استخدام التطبيق.</p>
  </section>
}
