import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { Button } from '@/components/ui/button'
import { formatIQD } from '@/lib/matching'

export const Route = createFileRoute('/app/admin')({
  component: Admin,
})

function Admin() {
  const user = useQuery(api.users.currentLoggedInUser)
  const isAdmin = !!user && user.isAdmin
  const payments = useQuery(api.billing.listPending, isAdmin ? {} : 'skip')
  const reports = useQuery(api.admin.listOpenReports, isAdmin ? {} : 'skip')
  const verifications = useQuery(api.admin.listIdentityVerifications, isAdmin ? {} : 'skip')
  const confirm = useMutation(api.billing.confirmRequest)
  const reject = useMutation(api.billing.rejectRequest)
  const suspend = useMutation(api.admin.suspendUser)
  const dismiss = useMutation(api.admin.dismissReport)
  const reviewIdentity = useMutation(api.identity.review)
  const [error, setError] = useState<string | null>(null)

  if (user === undefined) {
    return <p className="text-center text-muted-foreground">جاري التحميل...</p>
  }
  if (!isAdmin) {
    return <p className="rounded-xl bg-secondary p-4 text-sm">هذه الصفحة للمشرف فقط.</p>
  }

  async function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null)
    try {
      const res = await action()
      if (!res.ok) setError(res.message ?? 'صار خطأ.')
    } catch {
      setError('صار خطأ. جرّب مرة ثانية.')
    }
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-extrabold">الإدارة</h1>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-bold">طلبات الدفع (كي كارد)</h2>
        {payments === undefined ? (
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        ) : !payments.ok ? (
          <p className="text-sm">{payments.message}</p>
        ) : payments.items.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            ما في طلبات قيد المراجعة.
          </p>
        ) : (
          <ul className="space-y-3">
            {payments.items.map((p) => (
              <li key={p.requestId} className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
                <p className="font-bold">
                  {p.name || 'بدون اسم'} · {p.planLabel} · {formatIQD(p.priceIQD)}
                </p>
                <p dir="ltr" className="text-right text-muted-foreground">{p.email}</p>
                <p>صاحب التحويل: {p.payerName}</p>
                <p>
                  المرجع:{' '}
                  <span dir="ltr" className="font-medium">
                    {p.reference}
                  </span>
                </p>
                {p.receiptUrl && (
                  <a href={p.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex text-primary underline">
                    فتح وصل التحويل
                  </a>
                )}
                <p className="text-muted-foreground">
                  {new Date(p.createdAt).toLocaleString('ar-IQ')}
                </p>
                <p className="text-xs text-muted-foreground">
                  تأكد من وصول المبلغ في تطبيق كي كارد قبل التفعيل.
                </p>
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={() => void run(() => confirm({ requestId: p.requestId }))}>
                    تأكيد وتفعيل
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => void run(() => reject({ requestId: p.requestId }))}
                  >
                    رفض
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">طلبات توثيق الهوية</h2>
        {verifications === undefined ? <p className="text-sm text-muted-foreground">جاري التحميل...</p>
          : !verifications.ok ? <p className="text-sm">{verifications.message}</p>
          : verifications.items.length === 0 ? <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">ماكو طلبات توثيق جديدة.</p>
          : <ul className="space-y-3">{verifications.items.map((v) => <li key={v.id} className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
            <p className="font-bold">{v.name} · {v.documentType === 'passport' ? 'جواز سفر' : v.documentType === 'national_id' ? 'بطاقة وطنية' : 'وثيقة أخرى'}</p>
            <p className="text-xs text-muted-foreground">{new Date(v.createdAt).toLocaleString('ar-IQ')}</p>
            <div className="flex gap-2">{v.frontUrl && <a href={v.frontUrl} target="_blank" rel="noreferrer" className="text-primary underline">فتح الوجه الأمامي</a>}{v.backUrl && <a href={v.backUrl} target="_blank" rel="noreferrer" className="text-primary underline">فتح الوجه الخلفي</a>}</div>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => void run(() => reviewIdentity({ verificationId: v.id, status: 'approved' }))}>موافقة وتوثيق</Button>
              <Button variant="outline" className="flex-1" onClick={() => void run(() => reviewIdentity({ verificationId: v.id, status: 'rejected', note: 'الوثيقة غير واضحة أو غير صالحة.' }))}>رفض</Button>
            </div>
          </li>)}</ul>}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">البلاغات المفتوحة</h2>
        {reports === undefined ? (
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        ) : !reports.ok ? (
          <p className="text-sm">{reports.message}</p>
        ) : reports.items.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            ما في بلاغات مفتوحة.
          </p>
        ) : (
          <ul className="space-y-3">
            {reports.items.map((r) => (
              <li key={r.reportId} className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
                <p className="font-bold">
                  {r.reportedName} {r.reportedSuspended && '(موقوف)'}
                </p>
                <p>السبب: {r.reason}</p>
                {r.details && <p className="text-muted-foreground">{r.details}</p>}
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => void run(() => suspend({ reportId: r.reportId }))}
                  >
                    إيقاف الحساب
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => void run(() => dismiss({ reportId: r.reportId }))}
                  >
                    إغلاق البلاغ
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
