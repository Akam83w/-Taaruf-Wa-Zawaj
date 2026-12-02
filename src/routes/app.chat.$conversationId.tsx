import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { REPORT_REASONS } from '@/lib/matching'

export const Route = createFileRoute('/app/chat/$conversationId')({
  component: ChatPage,
})

function ChatPage() {
  const { conversationId } = Route.useParams()
  const id = conversationId as Id<'conversations'>
  const [profileOpen, setProfileOpen] = useState(false)
  const otherProfile = useQuery(api.chat.getOtherProfile, profileOpen ? { conversationId: id } : 'skip')
  const data = useQuery(api.chat.getConversation, { conversationId: id })
  const send = useMutation(api.chat.sendMessage)
  const block = useMutation(api.safety.blockUser)
  const report = useMutation(api.safety.reportUser)
  const navigate = useNavigate()

  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const messageCount = data && data.ok ? data.messages.length : 0
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messageCount])

  if (data === undefined) {
    return <p className="text-center text-muted-foreground">جاري التحميل...</p>
  }

  if (!data.ok) {
    return (
      <div className="space-y-4 rounded-xl border border-border bg-card p-5 text-center">
        <p className="font-bold">{data.message}</p>
        {data.code === 'SUBSCRIPTION_REQUIRED' && (
          <Button asChild>
            <Link to="/app/subscribe">فعّل الاشتراك</Link>
          </Button>
        )}
        <div>
          <Link to="/app/chats" className="text-sm text-muted-foreground underline">
            رجوع للمحادثات
          </Link>
        </div>
      </div>
    )
  }

  const otherUserId = data.otherUserId

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setError(null)
    setSending(true)
    try {
      const res = await send({ conversationId: id, text })
      if (res.ok) setText('')
      else setError(res.message)
    } catch {
      setError('ما انرسلت الرسالة. جرّب مرة ثانية.')
    } finally {
      setSending(false)
    }
  }

  async function doBlock() {
    if (!window.confirm('تريد تحظر هذا الشخص؟ ما راح تشوفه وما يشوفك.')) return
    try {
      const res = await block({ otherUserId })
      if (res.ok) await navigate({ to: '/app/chats' })
      else setError(res.message)
    } catch {
      setError('ما تم الحظر. جرّب مرة ثانية.')
    }
  }

  async function doReport() {
    if (!reason) {
      setError('اختر سبب البلاغ.')
      return
    }
    setError(null)
    try {
      const res = await report({ otherUserId, reason, details })
      if (res.ok) {
        setReportOpen(false)
        setMenuOpen(false)
        setNotice('وصلنا بلاغك وتم حظر هذا الشخص تلقائياً. شكراً لك.')
        await navigate({ to: '/app/chats' })
      } else {
        setError(res.message)
      }
    } catch {
      setError('ما انرسل البلاغ. جرّب مرة ثانية.')
    }
  }

  return (
    <section className="flex min-h-[70vh] flex-col space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Link to="/app/chats" className="text-sm text-muted-foreground underline">
          رجوع
        </Link>
        <h1 className="text-lg font-extrabold">{data.otherName}</h1>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={() => setProfileOpen((o) => !o)}>الملف الشخصي</Button>
          <Button variant="outline" size="sm" onClick={() => void doBlock()}>حظر</Button>
          <Button variant="ghost" size="sm" onClick={() => setMenuOpen((o) => !o)}>⋯</Button>
        </div>
      </div>

      {menuOpen && (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          {!reportOpen ? (
            <Button variant="outline" className="w-full" onClick={() => setReportOpen(true)}>
              إبلاغ عن هذا الحساب
            </Button>
          ) : (
            <div className="space-y-3">
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="">سبب البلاغ</option>
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <textarea
                className="min-h-20 w-full rounded-md border border-input bg-background p-3 text-sm"
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="تفاصيل إضافية (اختياري)"
              />
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => void doReport()}>
                  أرسل البلاغ
                </Button>
                <Button variant="ghost" onClick={() => setReportOpen(false)}>
                  إلغاء
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {profileOpen && (
        <div className="rounded-2xl border border-border bg-card p-4">
          {otherProfile === undefined ? (
            <p className="text-center text-sm text-muted-foreground">جاري تحميل الملف...</p>
          ) : 'ok' in otherProfile ? (
            <p className="text-sm text-muted-foreground">{otherProfile.message}</p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {otherProfile.avatarUrl ? <img src={otherProfile.avatarUrl} alt="" className="size-16 rounded-full object-cover" /> : <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-2xl font-bold">{otherProfile.name.charAt(0)}</span>}
                <div><h2 className="text-lg font-extrabold">{otherProfile.name}</h2><p className="text-sm text-muted-foreground">{otherProfile.age} سنة · {otherProfile.city}</p></div>
              </div>
              {otherProfile.education && <p className="text-sm"><strong>الدراسة:</strong> {otherProfile.education}</p>}
              {otherProfile.job && <p className="text-sm"><strong>العمل:</strong> {otherProfile.job}</p>}
              {otherProfile.goal && <p className="text-sm"><strong>الهدف:</strong> {otherProfile.goal}</p>}
              {otherProfile.interests.length > 0 && <div><p className="mb-1 text-sm font-bold">الاهتمامات</p><div className="flex flex-wrap gap-2">{otherProfile.interests.map((interest) => <span key={interest} className="rounded-full bg-secondary px-3 py-1 text-xs">{interest}</span>)}</div></div>}
              {otherProfile.bio && <p className="whitespace-pre-wrap text-sm leading-relaxed">{otherProfile.bio}</p>}
              {!otherProfile.education && !otherProfile.job && !otherProfile.goal && !otherProfile.interests.length && !otherProfile.bio && <p className="text-sm text-muted-foreground">هذا الشخص مخلي معلوماته الإضافية مخفية.</p>}
              <Button variant="ghost" size="sm" onClick={() => setProfileOpen(false)}>إغلاق الملف</Button>
            </div>
          )}
        </div>
      )}

      {notice && <p className="rounded-xl bg-secondary p-3 text-sm">{notice}</p>}

      <div className="flex-1 space-y-2 overflow-y-auto rounded-xl border border-border bg-card p-3">
        {data.messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            ابدأ بالسلام والتعارف باحترام.
          </p>
        ) : (
          data.messages.map((m) => (
            <div key={m.id} className={m.mine ? 'flex justify-start' : 'flex justify-end'}>
              <p
                className={
                  'max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm leading-relaxed ' +
                  (m.mine
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground')
                }
              >
                {m.text}
              </p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <form onSubmit={(e) => void submit(e)} className="flex gap-2">
        <Input
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب رسالتك..."
          disabled={sending}
        />
        <Button type="submit" disabled={sending || !text.trim()}>
          إرسال
        </Button>
      </form>
    </section>
  )
}
