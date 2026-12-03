import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'

export const Route = createFileRoute('/app/likes')({ component: LikesPage })

type Person = { userId: string; name: string; age: number; city: string; avatarUrl?: string | null; bio?: string; action: string; matched?: boolean }

function LikesPage() {
  const { t, language } = useLanguage()
  const result = useQuery(api.likes.list)
  const respond = useMutation(api.likes.respond)
  const start = useMutation(api.chat.startConversation)
  const navigate = useNavigate()
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming')
  const [busy, setBusy] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set())
  const [message, setMessage] = useState<string | null>(null)

  async function openChat(person: Person) {
    setBusy(person.userId); setMessage(null)
    try {
      const chat = await start({ otherUserId: person.userId })
      if (!chat.ok) throw new Error(chat.message)
      await navigate({ to: '/app/chat/$conversationId', params: { conversationId: chat.conversationId } })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر فتح المحادثة. حاول مرة ثانية.')
    } finally { setBusy(null) }
  }

  async function accept(person: Person) {
    setBusy(person.userId); setMessage(null)
    try {
      const answer = await respond({ otherUserId: person.userId, action: 'like' })
      if (!answer.ok) throw new Error(answer.message)
      setDismissed((old) => new Set(old).add(person.userId))
      if (answer.matched) {
        const chat = await start({ otherUserId: person.userId })
        if (chat.ok) await navigate({ to: '/app/chat/$conversationId', params: { conversationId: chat.conversationId } })
        else setMessage(chat.message)
      } else setMessage(t('likesSent'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : language === 'en' ? 'Could not complete the action.' : language === 'ku' ? 'نەتوانرا کردارەکە تەواو بکرێت.' : 'تعذر إكمال العملية.')
    } finally { setBusy(null) }
  }

  if (result === undefined) return <p className="py-12 text-center text-sm text-muted-foreground">{t('loading')}</p>
  if (!result.ok) return <p className="rounded-xl bg-destructive/10 p-4 text-sm">{result.message}</p>

  const incoming = (result.incoming as Person[]).filter((p) => !dismissed.has(p.userId))
  const outgoing = result.outgoing as Person[]
  const people = tab === 'incoming' ? incoming : outgoing

  return <section className="space-y-5">
    <div className="rounded-[26px] bg-gradient-to-l from-[#6f2346] to-[#b76b83] p-5 text-white">
      <p className="text-xs font-bold text-white/75">{'Naseeb · ' + t('likesSubtitle')}</p>
      <h1 className="mt-2 text-2xl font-extrabold">{t('likes')}</h1>
      <p className="mt-1 text-sm text-white/85">{t('likesSubtitle')}</p>
    </div>
    <div className="grid grid-cols-2 rounded-xl bg-secondary p-1">
      <button type="button" onClick={() => setTab('incoming')} className={'rounded-lg py-2.5 text-sm font-bold ' + (tab === 'incoming' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>{t('received')} ({incoming.length})</button>
      <button type="button" onClick={() => setTab('outgoing')} className={'rounded-lg py-2.5 text-sm font-bold ' + (tab === 'outgoing' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>{t('sent')} ({outgoing.length})</button>
    </div>
    {message && <p role="status" className="rounded-xl bg-secondary p-3 text-sm">{message}</p>}
    {people.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-secondary text-3xl">♡</div>
      <h2 className="mt-3 font-extrabold">{tab === 'incoming' ? t('noIncoming') : t('noOutgoing')}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{tab === 'incoming' ? t('completeAndInteract') : t('goDiscover')}</p>
    </div> : <div className="space-y-3">
      {people.map((p) => <article key={p.userId} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-secondary">
          {p.avatarUrl ? <img src={p.avatarUrl} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-2xl font-extrabold text-primary">{p.name.charAt(0)}</div>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-extrabold">{p.name}، {p.age}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{p.city}</p>
          {tab === 'outgoing' && <p className="mt-1 text-xs font-semibold text-primary">{p.action === 'pass' ? t('passedStatus') : p.matched ? 'إعجاب متبادل' : t('waiting')}</p>}
        </div>
        {tab === 'incoming' && <Button size="sm" className="shrink-0 rounded-xl bg-[#8e3158] text-white hover:bg-[#702342]" disabled={busy === p.userId} onClick={() => void accept(p)}>{busy === p.userId ? '…' : t('like')}</Button>}
        {tab === 'outgoing' && p.matched && <Button size="sm" className="shrink-0 rounded-xl bg-[#8e3158] text-white hover:bg-[#702342]" disabled={busy === p.userId} onClick={() => void openChat(p)}>{busy === p.userId ? '…' : 'فتح المحادثة'}</Button>}
      </article>)}
    </div>}
  </section>
}
