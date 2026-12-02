import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatIQD } from '@/lib/matching'
import { QRCodeSVG } from 'qrcode.react'

export const Route = createFileRoute('/app/subscribe')({
  component: Subscribe,
})

function Subscribe() {
  const info = useQuery(api.billing.getPaymentInfo)
  const status = useQuery(api.billing.getStatus)
  const createRequest = useMutation(api.billing.createRequest)

  const [planId, setPlanId] = useState('')
  const [payerName, setPayerName] = useState('')
  const [reference, setReference] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  if (info === undefined || status === undefined) {
    return <p className="text-center text-muted-foreground">جاري التحميل...</p>
  }
  if (!status.ok) {
    return <p className="rounded-xl bg-secondary p-4 text-sm">{status.message}</p>
  }

  const paymentReady = !!info.qiQrUrl || !!info.qiCardNumber
  const selectedPlan = planId || info.plans[0]?.id || ''

  async function submit() {
    setError(null)
    setBusy(true)
    try {
      const res = await createRequest({ planId: selectedPlan, payerName, reference })
      if (res.ok) {
        setSent(true)
        setPayerName('')
        setReference('')
      } else {
        setError(res.message)
      }
    } catch {
      setError('صار خطأ. جرّب مرة ثانية.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold">الاشتراك</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          التسجيل والترشيحات مجانية. المحادثة تحتاج اشتراكاً فعالاً.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        {!info.chatRequiresSubscription ? (
          <p className="font-bold">المحادثة مجانية حالياً.</p>
        ) : status.active && status.expiresAt ? (
          <p className="font-bold">
            اشتراكك فعّال حتى {new Date(status.expiresAt).toLocaleDateString('ar-IQ')}
          </p>
        ) : (
          <p className="font-bold">ما عندك اشتراك فعّال.</p>
        )}
      </div>

      {info.chatRequiresSubscription && (
        <>
          <ul className="space-y-2">
            {info.plans.map((p) => (
              <li key={p.id}>
                <label className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
                  <input
                    type="radio"
                    name="plan"
                    className="size-5 accent-primary"
                    checked={selectedPlan === p.id}
                    onChange={() => setPlanId(p.id)}
                  />
                  <span className="flex-1 font-medium">{p.label}</span>
                  <span className="font-extrabold text-primary">{formatIQD(p.priceIQD)}</span>
                </label>
              </li>
            ))}
          </ul>

          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <h2 className="font-bold">الدفع عبر كي كارد</h2>

            {!paymentReady ? (
              <p className="rounded-xl bg-secondary p-3 text-sm leading-relaxed text-secondary-foreground">
                الدفع عبر كي كارد قيد التجهيز وسيتفعّل قريباً. ما تحتاج تدفع الآن.
              </p>
            ) : (
              <>
                <div className="space-y-3 text-sm leading-relaxed">
                  {info.qiQrUrl && (
                    <div className="flex flex-col items-center gap-3 rounded-xl bg-white p-4">
                      <p className="font-bold text-slate-900">امسح رمز QR للدفع عبر SuperQi</p>
                      <QRCodeSVG value={info.qiQrUrl} size={220} level="H" includeMargin />
                      <p className="max-w-full break-all text-center text-xs text-slate-600" dir="ltr">
                        {info.qiQrUrl}
                      </p>
                    </div>
                  )}
                  {!info.qiQrUrl && info.qiCardNumber && (
                    <p>
                      حوّل مبلغ الباقة من تطبيق كي كارد إلى البطاقة:{' '}
                      <span dir="ltr" className="font-bold">{info.qiCardNumber}</span>
                      {info.qiCardHolder ? ` (باسم ${info.qiCardHolder})` : ''}
                    </p>
                  )}
                  <ol className="list-decimal space-y-1 pr-5">
                    <li>ادفع قيمة الباقة المحددة أعلاه باستخدام رمز QR.</li>
                    <li>اكتب اسم صاحب التحويل ورقم العملية بالأسفل.</li>
                    <li>نراجع الطلب ونفعّل اشتراكك بعد التأكد من وصول المبلغ.</li>
                  </ol>
                </div>

                {status.hasPendingRequest || sent ? (
                  <p role="status" className="rounded-xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">
                    طلبك قيد المراجعة. سيتفعّل اشتراكك بعد التأكد من التحويل.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <Input
                      value={payerName}
                      maxLength={60}
                      onChange={(e) => setPayerName(e.target.value)}
                      placeholder="اسم صاحب التحويل"
                    />
                    <Input
                      value={reference}
                      maxLength={60}
                      dir="ltr"
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="رقم العملية أو آخر 4 أرقام من البطاقة"
                    />
                    {error && (
                      <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
                        {error}
                      </p>
                    )}
                    <Button className="w-full" size="lg" disabled={busy} onClick={() => void submit()}>
                      {busy ? 'جاري الإرسال...' : 'أرسلت المبلغ، أرسل الطلب'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}
