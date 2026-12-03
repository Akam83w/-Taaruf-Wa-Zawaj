import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import type { Id } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { useLanguage, translateOption } from '@/lib/i18n'
import { CITIES } from '@/lib/matching'
import type { Goal } from '@/lib/matching'

export const Route = createFileRoute('/app/')({ component: Discover })

interface MatchView {
  userId: Id<'users'>; name: string; age: number; city: string; governorate: string; education: string; job: string;
  goal: Goal; goalHidden?: boolean; interests: string[]; bio: string; avatarUrl?: string | null;
  score: number; reasons: string[]; verified?: boolean
}

function Discover() {
  const { t, language } = useLanguage()
  const result = useQuery(api.profiles.discover)
  const respond = useMutation(api.likes.respond)
  const start = useMutation(api.chat.startConversation)
  const navigate = useNavigate()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [processedIds, setProcessedIds] = useState<Set<string>>(() => new Set())
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('الكل')
  const [minAge, setMinAge] = useState('18')
  const [maxAge, setMaxAge] = useState('70')
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const visible = useMemo(() => {
    if (!result?.ok) return []
    const q = search.trim().toLocaleLowerCase()
    return (result.matches as MatchView[]).filter((m) =>
      !processedIds.has(m.userId) && (city === 'الكل' || m.governorate === city) &&
      m.age >= Number(minAge || 18) && m.age <= Number(maxAge || 70) &&
      (!q || m.name.toLocaleLowerCase().includes(q))
    )
  }, [result, processedIds, search, city, minAge, maxAge])

  const swipeStart = useRef<{ x: number; y: number } | null>(null)

  function handleCardPointerDown(event: PointerEvent<HTMLElement>) {
    swipeStart.current = { x: event.clientX, y: event.clientY }
  }

  function handleCardPointerUp(event: PointerEvent<HTMLElement>, person: MatchView) {
    const startPoint = swipeStart.current
    swipeStart.current = null
    if (!startPoint || busyId === person.userId) return
    const dx = event.clientX - startPoint.x
    const dy = event.clientY - startPoint.y
    if (Math.abs(dx) > 85 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      void choose(person, dx > 0 ? 'like' : 'pass')
    }
  }

  async function choose(person: MatchView, action: 'like' | 'pass') {
    setBusyId(person.userId); setNotice(null)
    try {
      const response = await respond({ otherUserId: person.userId, action })
      if (!response.ok) throw new Error(response.message)
      setProcessedIds((old) => new Set(old).add(person.userId))
      if (action === 'pass') setNotice({ tone: 'success', text: t('passed') })
      else if (response.matched) {
        setNotice({ tone: 'success', text: (language === 'en' ? 'You matched with ' : language === 'ku' ? 'حەزی دوولایەنە لەگەڵ ' : 'صار إعجاب متبادل بينك وبين ') + person.name + '!' })
        const conversation = await start({ otherUserId: person.userId })
        if (conversation.ok) await navigate({ to: '/app/chat/$conversationId', params: { conversationId: conversation.conversationId } })
        else setNotice({ tone: 'error', text: conversation.message })
      } else setNotice({ tone: 'success', text: t('likesSent') + ' ' + person.name })
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : (language === 'en' ? 'Could not complete this action. Try again.' : language === 'ku' ? 'نەتوانرا ئەم کردارە تەواو بکرێت. دووبارە هەوڵ بدەرەوە.' : 'تعذر تنفيذ العملية. جرّب مرة ثانية.') })
    } finally { setBusyId(null) }
  }

  if (result === undefined) return <div className="grid min-h-[55vh] place-items-center"><p className="text-sm text-muted-foreground">{t('loading')}</p></div>
  if (!result.ok) return <p className="rounded-2xl border border-border bg-card p-5 text-sm">{result.message}</p>

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-[28px] bg-gradient-to-l from-[#6f2346] via-[#8e3158] to-[#b76b83] p-5 text-white shadow-lg">
        <div className="flex items-center justify-between gap-3"><div>
          <p className="text-xs font-bold tracking-wide text-white/75">{'Naseeb · ' + t('discoveryTagline')}</p>
          <h1 className="mt-2 text-2xl font-extrabold">{t('discover')}</h1>
          <p className="mt-1 text-sm text-white/80">{t('discoverSubtitle')}</p>
        </div><div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10 text-3xl">♡</div></div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-white/85"><span className="rounded-full bg-white/15 px-3 py-1.5">{t('mutualLike')}</span><span className="rounded-full bg-white/15 px-3 py-1.5">{t('privateChat')}</span><span className="rounded-full bg-white/15 px-3 py-1.5">{language === 'en' ? 'Privacy' : language === 'ku' ? 'تایبەتمەندی' : 'خصوصية'}</span></div>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between"><h2 className="font-extrabold">{t('filters')}</h2><button type="button" className="text-xs font-bold text-primary" onClick={() => { setSearch(''); setCity('الكل'); setMinAge('18'); setMaxAge('70') }}>{t('clearFilters')}</button></div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('searchPlaceholder')} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
        <div className="grid grid-cols-3 gap-2">
          <label className="col-span-3 space-y-1"><span className="text-xs font-semibold text-muted-foreground">{t('governorate')}</span><select value={city} onChange={(e) => setCity(e.target.value)} className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="الكل">{t('allCities')}</option>{CITIES.map((item) => <option key={item} value={item}>{translateOption(item, language)}</option>)}</select></label>
          <label className="space-y-1"><span className="text-xs font-semibold text-muted-foreground">{t('minAge')}</span><input type="number" min="18" max="70" value={minAge} onChange={(e) => setMinAge(e.target.value)} className="h-10 w-full rounded-xl border border-input bg-background px-2 text-sm" /></label>
          <label className="col-span-2 space-y-1"><span className="text-xs font-semibold text-muted-foreground">{t('maxAge')}</span><input type="number" min="18" max="70" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="h-10 w-full rounded-xl border border-input bg-background px-2 text-sm" /></label>
        </div><div className="space-y-1"><p className="text-xs text-muted-foreground">{t('matchingHint')}</p><p className="text-xs font-semibold text-primary">{t('swipeHint')}</p></div>
      </div>
      {notice && <p role="status" className={notice.tone === 'success' ? 'rounded-xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300' : 'rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive'}>{notice.text}</p>}
      <div className="flex items-center justify-between"><h2 className="font-extrabold">{t('suggestions')}</h2><span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{visible.length} {t('profile')}</span></div>
      {visible.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center"><div className="mx-auto grid size-16 place-items-center rounded-2xl bg-secondary text-3xl">♡</div><h3 className="mt-4 font-extrabold">{result.matches.length === 0 ? t('noProfiles') : t('noFilterResults')}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{result.matches.length === 0 ? t('noProfilesText') : t('noResultsText')}</p><Button variant="outline" className="mt-4" onClick={() => { setSearch(''); setCity('الكل'); setMinAge('18'); setMaxAge('70'); setProcessedIds(new Set()) }}>{t('resetSearch')}</Button></div> :
        <div className="space-y-4">{visible.map((m) => <article key={m.userId} onPointerDown={handleCardPointerDown} onPointerUp={(event) => handleCardPointerUp(event, m)} onPointerCancel={() => { swipeStart.current = null }} className="touch-pan-y overflow-hidden rounded-[26px] border border-border bg-card shadow-sm">
          <div className="relative h-64 overflow-hidden bg-gradient-to-br from-[#f1dce4] via-[#ead5dc] to-[#d5e7e2]">
            {m.avatarUrl ? <img src={m.avatarUrl} alt={'صورة ' + m.name} className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_50%_35%,#fff8fb_0%,#ead5df_45%,#c8ded8_100%)]"><div className="grid size-32 place-items-center rounded-full border-4 border-white/80 bg-white/60 text-6xl font-extrabold text-[#8e3158] shadow-xl">{m.name.charAt(0)}</div></div>}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 pt-16 text-white"><div className="flex items-end justify-between gap-3"><div><h3 className="text-2xl font-extrabold">{m.name}، {m.age}</h3><p className="mt-1 text-sm text-white/90">{translateOption(m.city, language)}{m.job !== 'غير معروض' ? ' · ' + m.job : ''}</p></div><span className="rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-sm font-extrabold backdrop-blur">{m.score}% {t('compatibility')}</span></div></div>
          </div>
          <div className="space-y-4 p-4"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">{m.goalHidden ? t('goalHidden') : m.goal === 'marriage' ? t('marriage') : t('acquaintance')}</span>{m.education !== 'غير معروض' && <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium">{translateOption(m.education, language)}</span>}{m.verified && <span title="تمت مراجعة وثيقة الهوية والموافقة عليها يدوياً" className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"><span aria-hidden="true">✓</span> هوية مؤكدة</span>}{m.reasons.slice(0, 2).map((reason) => <span key={reason} className="rounded-full bg-secondary px-3 py-1.5 text-xs">{reason}</span>)}</div>
            {m.bio && m.bio !== 'غير معروض' && <p className="text-sm leading-7 text-foreground/85">{m.bio}</p>}
            {m.interests.length > 0 && <div><p className="mb-2 text-xs font-bold text-muted-foreground">{t('interestsLabel')}</p><div className="flex flex-wrap gap-2">{m.interests.map((item) => <span key={item} className="rounded-lg border border-border px-2.5 py-1 text-xs">{translateOption(item, language)}</span>)}</div></div>}
            {expandedId === m.userId && <div className="space-y-2 rounded-xl bg-secondary/60 p-3 text-sm"><p><strong>{t('city')}:</strong> {translateOption(m.city, language)}</p>{m.education !== 'غير معروض' && <p><strong>{t('educationLabel')}:</strong> {translateOption(m.education, language)}</p>}{m.job !== 'غير معروض' && <p><strong>{t('job')}:</strong> {m.job}</p>}{!m.goalHidden && <p><strong>{t('goalLabel')}:</strong> {m.goal === 'marriage' ? t('marriage') : t('acquaintance')}</p>}{m.bio === 'غير معروض' && <p className="text-muted-foreground">{language === 'en' ? 'Some information is hidden by this member’s privacy settings.' : language === 'ku' ? 'هەندێک زانیاری بەهۆی ڕێکخستنی تایبەتمەندیی ئەندامەکەوە شاراوەتەوە.' : 'بعض المعلومات مخفية حسب إعدادات الخصوصية لصاحب الملف.'}</p>}</div>}
            <button type="button" onClick={() => setExpandedId(expandedId === m.userId ? null : m.userId)} className="w-full text-center text-sm font-bold text-primary">{expandedId === m.userId ? t('hideDetails') : t('showDetails')}</button>
            <div className="grid grid-cols-[1fr_1.4fr] gap-3 border-t border-border pt-4"><Button variant="outline" className="h-12 rounded-xl" disabled={busyId === m.userId} onClick={() => void choose(m, 'pass')}>{t('pass')}</Button><Button className="h-12 rounded-xl bg-[#8e3158] text-white hover:bg-[#702342]" disabled={busyId === m.userId} onClick={() => void choose(m, 'like')}>{busyId === m.userId ? t('justMoment') : '♡ ' + t('like')}</Button></div>
          </div></article>)}</div>}
    </section>
  )
}