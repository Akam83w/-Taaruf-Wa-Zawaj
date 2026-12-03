import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'

export const Route = createFileRoute('/app/blocked')({ component: BlockedUsersPage })

type BlockedPerson = {
  userId: string
  name: string
  age: number
  city: string
  avatarUrl?: string | null
  blockedByMe: boolean
  blockedMe: boolean
}

function BlockedUsersPage() {
  const { t } = useLanguage()
  const result = useQuery(api.safety.listBlocks)
  const unblock = useMutation(api.safety.unblockUser)
  const [tab, setTab] = useState<'blockedByMe' | 'blockedMe'>('blockedByMe')
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function removeBlock(person: BlockedPerson) {
    if (!window.confirm(t('unblockConfirm'))) return
    setBusy(person.userId)
    setNotice(null)
    try {
      const response = await unblock({ otherUserId: person.userId })
      if (!response.ok) throw new Error(response.message)
      setNotice(t('unblockSuccess'))
    } catch {
      setNotice(t('unblockError'))
    } finally {
      setBusy(null)
    }
  }

  if (result === undefined) return <p className="py-10 text-center text-sm text-muted-foreground">{t('loading')}</p>
  if (!result.ok) return <p className="rounded-xl bg-destructive/10 p-4 text-sm">{result.message}</p>

  const mine = result.blockedByMe as BlockedPerson[]
  const theirs = result.blockedMe as BlockedPerson[]
  const people = tab === 'blockedByMe' ? mine : theirs

  return <section className="space-y-5">
    <div className="rounded-[26px] bg-gradient-to-l from-[#6f2346] to-[#b76b83] p-5 text-white">
      <p className="text-xs font-bold text-white/75">Naseeb · {t('blockedUsers')}</p>
      <h1 className="mt-2 text-2xl font-extrabold">{t('blockedUsers')}</h1>
      <p className="mt-1 text-sm text-white/85">{t('blockedByMe')} ({mine.length}) · {t('blockedMe')} ({theirs.length})</p>
    </div>

    <div className="grid grid-cols-2 rounded-xl bg-secondary p-1">
      <button type="button" onClick={() => setTab('blockedByMe')} className={'rounded-lg py-2.5 text-sm font-bold ' + (tab === 'blockedByMe' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>{t('blockedByMe')} ({mine.length})</button>
      <button type="button" onClick={() => setTab('blockedMe')} className={'rounded-lg py-2.5 text-sm font-bold ' + (tab === 'blockedMe' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>{t('blockedMe')} ({theirs.length})</button>
    </div>

    {notice && <p role="status" className="rounded-xl bg-secondary p-3 text-sm">{notice}</p>}

    {people.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-secondary text-3xl">⊘</div>
      <h2 className="mt-3 font-extrabold">{tab === 'blockedByMe' ? t('noBlockedByMe') : t('noBlockedMe')}</h2>
    </div> : <div className="space-y-3">
      {people.map((person) => <article key={person.userId} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-secondary">
          {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-2xl font-extrabold text-primary">{person.name.charAt(0)}</div>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-extrabold">{person.name}، {person.age}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{person.city}</p>
          <p className="mt-1 text-xs font-bold text-destructive">{tab === 'blockedByMe' ? t('youBlockedThis') : t('blockedYou')}</p>
        </div>
        {tab === 'blockedByMe' && <Button size="sm" variant="outline" className="shrink-0 rounded-xl" disabled={busy === person.userId} onClick={() => void removeBlock(person)}>{busy === person.userId ? '…' : t('unblock')}</Button>}
        {tab === 'blockedMe' && <span className="shrink-0 rounded-full bg-destructive/10 px-3 py-1.5 text-xs font-bold text-destructive">{t('blockedTag')}</span>}
      </article>)}
    </div>}
  </section>
}
