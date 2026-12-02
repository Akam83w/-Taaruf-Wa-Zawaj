import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { Button } from '@/components/ui/button'
import { GOAL_LABEL } from '@/lib/matching'
import type { Goal } from '@/lib/matching'

export const Route = createFileRoute('/app/')({
  component: Discover,
})

interface MatchView {
  userId: Id<'users'>
  name: string
  age: number
  city: string
  education: string
  job: string
  goal: Goal
  goalHidden?: boolean
  interests: string[]
  bio: string
  score: number
  reasons: string[]
}

function Discover() {
  const result = useQuery(api.profiles.discover)
  const start = useMutation(api.chat.startConversation)
  const navigate = useNavigate()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function openChat(userId: Id<'users'>) {
    setError(null)
    setBusyId(userId)
    try {
      const res = await start({ otherUserId: userId })
      if (res.ok) {
        await navigate({
          to: '/app/chat/$conversationId',
          params: { conversationId: res.conversationId },
        })
      } else if (res.code === 'SUBSCRIPTION_REQUIRED') {
        await navigate({ to: '/app/subscribe' })
      } else {
        setError(res.message)
      }
    } catch {
      setError('صار خطأ. جرّب مرة ثانية.')
    } finally {
      setBusyId(null)
    }
  }

  if (result === undefined) {
    return <p className="text-center text-muted-foreground">جاري التحميل...</p>
  }
  if (!result.ok) {
    return <p className="rounded-xl bg-secondary p-4 text-sm">{result.message}</p>
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold">ترشيحاتك</h1>
        <p className="text-sm text-muted-foreground">
          أشخاص حقيقيون مسجلون بالتطبيق، مرتبون حسب نسبة التوافق.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {result.matches.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-5 text-center leading-relaxed">
          <p className="font-bold">ما في ترشيحات تطابق شروطك حالياً</p>
          <p className="text-sm text-muted-foreground">
            التطبيق جديد وعدد المسجلين قليل. جرّب توسّع نطاق العمر أو ألغِ شرط المدينة من "حسابي"، ورجّع بعد يوم أو يومين.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {result.matches.map((m: MatchView) => (
            <li key={m.userId} className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-lg font-extrabold text-secondary-foreground">
                  {m.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {m.name}، {m.age} سنة
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {m.city} · {m.job} · {m.education}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-extrabold text-primary">{m.score}%</p>
                  <p className="text-xs text-muted-foreground">توافق</p>
                </div>
              </div>

              {m.bio && <p className="text-sm leading-relaxed">{m.bio}</p>}

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  {m.goalHidden ? 'الهدف مخفي' : GOAL_LABEL[m.goal]}
                </span>
                {m.reasons.map((r) => (
                  <span
                    key={r}
                    className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
                  >
                    {r}
                  </span>
                ))}
              </div>

              {expandedId === m.userId && (
                <div className="space-y-2 rounded-xl border border-border bg-background p-3 text-sm">
                  <h3 className="font-bold">الملف الشخصي — المعلومات الظاهرة للعام</h3>
                  {m.education !== 'غير معروض' && <p><strong>الدراسة:</strong> {m.education}</p>}
                  {m.job !== 'غير معروض' && <p><strong>العمل:</strong> {m.job}</p>}
                  {!m.goalHidden && <p><strong>الهدف:</strong> {GOAL_LABEL[m.goal]}</p>}
                  {m.interests.length > 0 && <p><strong>الاهتمامات:</strong> {m.interests.join('، ')}</p>}
                  {m.bio !== 'غير معروض' && <p className="whitespace-pre-wrap">{m.bio}</p>}
                  {m.education === 'غير معروض' && m.job === 'غير معروض' && m.goalHidden && m.interests.length === 0 && m.bio === 'غير معروض' && <p className="text-muted-foreground">هذا الشخص مخفي معلوماته الإضافية.</p>}
                </div>
              )}
              <Button variant="outline" className="w-full" onClick={() => setExpandedId(expandedId === m.userId ? null : m.userId)}>
                {expandedId === m.userId ? 'إغلاق الملف الشخصي' : 'عرض الملف الشخصي'}
              </Button>
              <Button
                className="w-full"
                disabled={busyId === m.userId}
                onClick={() => void openChat(m.userId)}
              >
                {busyId === m.userId ? 'جاري الفتح...' : 'ابدأ محادثة'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
