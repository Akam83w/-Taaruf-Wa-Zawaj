import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'
import { formatIQD } from '@/lib/matching'
import { QRCodeSVG } from 'qrcode.react'
import { useLanguage } from '@/lib/i18n'

export const Route = createFileRoute('/app/subscribe')({
  component: Subscribe,
})

function Subscribe() {
  const { t, language } = useLanguage()
  const info = useQuery(api.billing.getPaymentInfo)
  const status = useQuery(api.billing.getStatus)
  const createRequest = useMutation(api.billing.createRequest)

  const [planId, setPlanId] = useState('')
  const [payerName, setPayerName] = useState('')
  const [reference, setReference] = useState('')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  if (info === undefined || status === undefined) {
    return <p className="text-center text-muted-foreground">{t('loading')}</p>
  }
  if (!status.ok) {
    return <p className="rounded-xl bg-secondary p-4 text-sm">{status.message}</p>
  }

  const paymentReady = !!info.qiQrUrl || !!info.qiCardNumber
  const selectedPlan = planId || info.plans[0]?.id || ''

  async function submit() {
    setError(null)
    setBusy(true)
    let receiptPath: string | undefined
    try {
      if (receiptFile) {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError || !authData.user) throw new Error(t('sessionExpired'))
        const safeName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 70)
        receiptPath = `${authData.user.id}/${crypto.randomUUID()}-${safeName}`
        const { error: uploadError } = await supabase.storage.from('payment-receipts').upload(receiptPath, receiptFile, {
          upsert: false,
          contentType: receiptFile.type,
        })
        if (uploadError) throw uploadError
      }
      const res = await createRequest({ planId: selectedPlan, payerName, reference, receiptPath })
      if (res.ok) {
        setSent(true)
        setPayerName('')
        setReference('')
        setReceiptFile(null)
      } else {
        if (receiptPath) await supabase.storage.from('payment-receipts').remove([receiptPath])
        setError(res.message)
      }
    } catch (error) {
      if (receiptPath) await supabase.storage.from('payment-receipts').remove([receiptPath])
      setError(error instanceof Error ? error.message : t('genericError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold">{t('subscriptionHeading')}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('subscriptionText')}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        {!info.chatRequiresSubscription ? (
          <p className="font-bold">{t('chatFree')}</p>
        ) : status.active && status.expiresAt ? (
          <p className="font-bold">
            {t('activeUntil')} {new Date(status.expiresAt).toLocaleDateString(language === 'en' ? 'en-US' : language === 'ku' ? 'ku' : 'ar-IQ')}
          </p>
        ) : (
          <p className="font-bold">{t('noSubscription')}</p>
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
            <h2 className="font-bold">{t('payment')}</h2>

            {!paymentReady ? (
              <p className="rounded-xl bg-secondary p-3 text-sm leading-relaxed text-secondary-foreground">
                {t('paymentSoon')}
              </p>
            ) : (
              <>
                <div className="space-y-3 text-sm leading-relaxed">
                  {info.qiQrUrl && (
                    <div className="flex flex-col items-center gap-3 rounded-xl bg-white p-4">
                      <p className="font-bold text-slate-900">{t('scanQR')}</p>
                      <QRCodeSVG value={info.qiQrUrl} size={220} level="H" includeMargin />
                      <p className="max-w-full break-all text-center text-xs text-slate-600" dir="ltr">
                        {info.qiQrUrl}
                      </p>
                    </div>
                  )}
                  {!info.qiQrUrl && info.qiCardNumber && (
                    <p>
                      {t('transferCard')}{' '}
                      <span dir="ltr" className="font-bold">{info.qiCardNumber}</span>
                      {info.qiCardHolder ? ` (باسم ${info.qiCardHolder})` : ''}
                    </p>
                  )}
                  <ol className="list-decimal space-y-1 pr-5">
                    <li>{t('payStep1')}</li>
                    <li>{t('payStep2')}</li>
                    <li>{t('payStep3')}</li>
                  </ol>
                </div>

                {status.hasPendingRequest || sent ? (
                  <p role="status" className="rounded-xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">
                    {t('pending')}
                  </p>
                ) : (
                  <div className="space-y-3">
                    <Input
                      value={payerName}
                      maxLength={60}
                      onChange={(e) => setPayerName(e.target.value)}
                      placeholder={t('payer')}
                    />
                    <Input
                      value={reference}
                      maxLength={60}
                      dir="ltr"
                      onChange={(e) => setReference(e.target.value)}
                      placeholder={t('transaction')}
                    />
                    <label className="block space-y-2 text-sm">
                      <span className="font-medium">{t('receipt')}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.currentTarget.files?.[0] ?? null
                          if (file && file.size > 5 * 1024 * 1024) {
                            setReceiptFile(null)
                            setError(t('receiptSize'))
                          } else {
                            setError(null)
                            setReceiptFile(file)
                          }
                          e.currentTarget.value = ''
                        }}
                        className="block w-full text-sm"
                      />
                      {receiptFile && <span className="block text-xs text-muted-foreground">{receiptFile.name}</span>}
                    </label>
                    {error && (
                      <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
                        {error}
                      </p>
                    )}
                    <Button className="w-full" size="lg" disabled={busy} onClick={() => void submit()}>
                      {busy ? t('sending') : t('submitPayment')}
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
