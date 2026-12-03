import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

type AnyArgs = Record<string, any>
type Result = { ok: true; [key: string]: any } | { ok: false; code: string; message: string }
const fail = (code: string, message: string): Result => ({ ok: false, code, message })
const ok = (value: Record<string, any> = {}): Result => ({ ok: true, ...value })
const QR_URL = 'https://m.banqi.qi.iq/shortlink/web/csb/t53lbh6g'
const EDUCATION_TO_DB: Record<string, string> = {
  'ابتدائية': 'primary', 'متوسطة': 'secondary', 'إعدادية': 'secondary',
  'دبلوم': 'diploma', 'بكالوريوس': 'bachelor', 'دراسات عليا': 'master',
}
const EDUCATION_FROM_DB: Record<string, string> = {
  primary: 'ابتدائية', secondary: 'إعدادية', diploma: 'دبلوم',
  bachelor: 'بكالوريوس', master: 'دراسات عليا', phd: 'دراسات عليا', other: 'غير محدد',
}
const REPORT_REASON_TO_DB: Record<string, string> = {
  'إساءة أو تحرش': 'harassment', 'حساب وهمي': 'fake_profile',
  'طلب مال أو احتيال': 'scam', 'محتوى غير لائق': 'inappropriate_content', 'سبب آخر': 'other',
}
const REPORT_REASON_FROM_DB: Record<string, string> = {
  harassment: 'إساءة أو تحرش', fake_profile: 'حساب وهمي', scam: 'طلب مال أو احتيال',
  inappropriate_content: 'محتوى غير لائق', underage: 'قاصر', other: 'سبب آخر',
}
const CITY_GOVERNORATES: Record<string, string> = {
  'بغداد': 'بغداد', 'نينوى': 'نينوى', 'البصرة': 'البصرة', 'أربيل': 'أربيل',
  'السليمانية': 'السليمانية', 'دهوك': 'دهوك', 'كركوك': 'كركوك', 'الأنبار': 'الأنبار',
  'ديالى': 'ديالى', 'صلاح الدين': 'صلاح الدين', 'بابل': 'بابل', 'كربلاء': 'كربلاء',
  'النجف': 'النجف', 'واسط': 'واسط', 'ميسان': 'ميسان', 'ذي قار': 'ذي قار',
  'المثنى': 'المثنى', 'القادسية': 'القادسية',
  'الموصل': 'نينوى', 'الحمدانية': 'نينوى', 'تلعفر': 'نينوى', 'سنجار': 'نينوى', 'بعشيقة': 'نينوى',
  'بغداد الجديدة': 'بغداد', 'أبو غريب': 'بغداد', 'المدائن': 'بغداد', 'أربيل': 'أربيل',
  'الزبير': 'البصرة', 'القرنة': 'البصرة', 'سوران': 'أربيل',
  'زاخو': 'دهوك', 'عقرة': 'دهوك', 'حلبجة': 'السليمانية', 'الحويجة': 'كركوك',
  'الرمادي': 'الأنبار', 'الفلوجة': 'الأنبار', 'حديثة': 'الأنبار',
  'بعقوبة': 'ديالى', 'خانقين': 'ديالى', 'تكريت': 'صلاح الدين', 'سامراء': 'صلاح الدين',
  'الحلة': 'بابل', 'المسيب': 'بابل', 'الكوت': 'واسط', 'العمارة': 'ميسان',
  'الناصرية': 'ذي قار', 'السماوة': 'المثنى', 'الديوانية': 'القادسية',
}
function cityToGovernorate(value?: string | null) {
  return CITY_GOVERNORATES[value || ''] || ''
}
const ageFromDate = (birthDate: string) => {
  const d = new Date(`${birthDate}T00:00:00`)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--
  return age
}
async function currentUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('UNAUTHENTICATED')
  return data.user
}
async function profileRow(userId: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data
}
async function signedAvatar(path?: string | null) {
  if (!path) return null
  const { data, error } = await supabase.storage.from('profile-photos').createSignedUrl(path, 1800)
  return error ? null : data.signedUrl
}
async function mapProfile(row: any, own = false) {
  const userStatus = own
    ? await supabase.from('users').select('status').eq('id', row.user_id).maybeSingle()
    : { data: null, error: null }
  return {
    _id: row.user_id,
    name: row.display_name,
    gender: row.gender,
    age: ageFromDate(row.birth_date),
    birthDate: row.birth_date,
    city: row.city || 'مدينة عراقية أخرى',
    governorate: cityToGovernorate(row.city),
    education: EDUCATION_FROM_DB[row.education] || 'غير محدد',
    job: row.job_title || 'غير محدد',
    goal: row.relationship_goal === 'acquaintance' ? 'acquaintance' : 'marriage',
    interests: row.interests || [],
    bio: row.about_me || '',
    minAge: row.min_age ?? 20,
    maxAge: row.max_age ?? 40,
    sameCityOnly: row.same_city_only ?? false,
    verified: row.is_verified === true,
    showInterests: row.show_interests === true,
    showBio: row.show_bio === true,
    showJob: row.show_job === true,
    showEducation: row.show_education === true,
    showGoal: row.show_goal === true,
    avatarUrl: await signedAvatar(row.avatar_path),
    suspended: userStatus.data?.status === 'suspended' || userStatus.data?.status === 'banned',
    _creationTime: new Date(row.created_at).getTime(),
  }
}
async function subscriptionActive(userId: string) {
  const { data, error } = await supabase.from('subscriptions').select('id')
    .eq('user_id', userId).eq('is_active', true).gt('ends_at', new Date().toISOString())
    .order('ends_at', { ascending: false }).limit(1)
  if (error) throw error
  return (data?.length ?? 0) > 0
}
function workCategory(value: string) {
  const text = String(value || '').trim().toLocaleLowerCase()
  if (!text) return ''
  if (text.includes('طالب') || text.includes('طالبة') || text.includes('student')) return 'student'
  if (text.includes('لا أعمل') || text.includes('عاطل') || text.includes('بدون عمل') || text.includes('unemployed')) return 'not-working'
  if (text.includes('غير محدد') || text.includes('غير معروض')) return ''
  return 'working'
}

function scoreMatch(me: any, other: any) {
  if (me.gender === other.gender) return null
  let score = 0
  const reasons: string[] = []
  if (me.governorate && me.governorate === other.governorate) {
    score += 40
    reasons.push('من نفس المحافظة')
  }
  const myWork = me.showJob && other.showJob ? workCategory(me.job) : ''
  const theirWork = me.showJob && other.showJob ? workCategory(other.job) : ''
  if (myWork && theirWork && myWork === theirWork) {
    score += 30
    reasons.push(myWork === 'student' ? 'كلاكما طالبان' : myWork === 'working' ? 'نفس فئة العمل' : 'نفس الحالة المهنية')
  }
  const educationOrder = ['ابتدائية', 'متوسطة', 'إعدادية', 'دبلوم', 'بكالوريوس', 'دراسات عليا']
  const mine = me.showEducation ? educationOrder.indexOf(me.education) : -1
  const theirs = other.showEducation ? educationOrder.indexOf(other.education) : -1
  if (mine >= 0 && theirs >= 0) {
    const distance = Math.abs(mine - theirs)
    if (distance === 0) {
      score += 30
      reasons.push('نفس التحصيل الدراسي')
    } else if (distance === 1) {
      score += 20
      reasons.push('تحصيل دراسي متقارب')
    } else {
      score += 10
    }
  }
  return { score, reasons }
}

async function queryApi(path: string, args: AnyArgs = {}): Promise<any> {
  if (path === 'users.currentLoggedInUser') {
    const user = await currentUser()
    const { data, error } = await supabase.from('users').select('role,status').eq('id', user.id).maybeSingle()
    if (error) throw error
    return { _id: user.id, email: user.email ?? '', isAdmin: data?.role === 'admin' && data?.status === 'active' }
  }
  if (path === 'profiles.getMine') {
    const user = await currentUser()
    const row = await profileRow(user.id)
    return row ? mapProfile(row, true) : null
  }
  if (path === 'identity.getMine') {
    const user = await currentUser()
    const { data, error } = await supabase.from('identity_verifications')
      .select('id,document_type,status,admin_note,created_at,reviewed_at')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (error) throw error
    return data
  }
  if (path === 'admin.listIdentityVerifications') {
    const user = await currentUser()
    const { data: me, error: meError } = await supabase.from('users').select('role,status').eq('id', user.id).maybeSingle()
    if (meError) throw meError
    if (me?.role !== 'admin' || me.status !== 'active') return fail('FORBIDDEN', 'هذه الصفحة للمشرف فقط.')
    const { data, error } = await supabase.from('identity_verifications').select('*')
      .eq('status', 'pending').order('created_at', { ascending: true }).limit(50)
    if (error) throw error
    return ok({ items: await Promise.all((data || []).map(async (v: any) => {
      const [front, back] = await Promise.all([
        supabase.storage.from('verification-documents').createSignedUrl(v.front_path, 600),
        v.back_path ? supabase.storage.from('verification-documents').createSignedUrl(v.back_path, 600) : Promise.resolve({ data: null, error: null }),
      ])
      const { data: p } = await supabase.from('profiles').select('display_name').eq('user_id', v.user_id).maybeSingle()
      return { id: v.id, userId: v.user_id, name: p?.display_name || 'عضو', documentType: v.document_type, frontUrl: front.data?.signedUrl || null, backUrl: back.data?.signedUrl || null, createdAt: v.created_at }
    })) })
  }
  if (path === 'profiles.discover') {
    const user = await currentUser()
    const mineRow = await profileRow(user.id)
    if (!mineRow) return fail('NO_PROFILE', 'أكمل ملفك الشخصي أولاً.')
    const mine = await mapProfile(mineRow, true)
    if (mine.suspended) return fail('SUSPENDED', 'حسابك موقوف.')
    const [{ data, error }, { data: outgoing, error: likesError }] = await Promise.all([
      supabase.from('profiles').select('*').eq('is_visible', true).neq('user_id', user.id),
      supabase.from('likes').select('to_user,action').eq('from_user', user.id),
    ])
    if (error) throw error
    if (likesError) throw likesError
    const { data: blockRows, error: blockError } = await supabase.from('blocks').select('blocker_id,blocked_id').or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`)
    if (blockError) throw blockError
    const blockedIds = new Set((blockRows || []).map((b: any) => b.blocker_id === user.id ? b.blocked_id : b.blocker_id))
    const seen = new Set((outgoing || []).map((item: any) => item.to_user))
    const candidates = await Promise.all((data || []).filter((row: any) => !seen.has(row.user_id) && !blockedIds.has(row.user_id)).map((row: any) => mapProfile(row)))
    const matches = candidates.flatMap((candidate: any) => {
      const result = scoreMatch(mine, candidate)
      if (!result || candidate.suspended) return []
      // Apply the current member's saved partner preferences before ranking.
      if (candidate.age < mine.minAge || candidate.age > mine.maxAge) return []
      if (mine.sameCityOnly && candidate.city !== mine.city) return []
      return [{
        userId: candidate._id, name: candidate.name, age: candidate.age, city: candidate.city, governorate: candidate.governorate, verified: candidate.verified,
        avatarUrl: candidate.avatarUrl,
        education: candidate.showEducation ? candidate.education : 'غير معروض',
        job: candidate.showJob ? candidate.job : 'غير معروض',
        goal: candidate.goal, goalHidden: !candidate.showGoal,
        interests: candidate.showInterests ? candidate.interests : [],
        bio: candidate.showBio ? candidate.bio : 'غير معروض',
        score: result.score, reasons: result.reasons,
      }]
    }).sort((a: any, b: any) => b.score - a.score)
    return ok({ matches })
  }
  if (path === 'likes.list') {
    const user = await currentUser()
    const [{ data: incoming, error: incomingError }, { data: outgoing, error: outgoingError }, { data: matches, error: matchesError }, { data: blockRows, error: blockError }] = await Promise.all([
      supabase.from('likes').select('from_user,action,created_at').eq('to_user', user.id).in('action', ['like', 'super_like']).order('created_at', { ascending: false }).limit(100),
      supabase.from('likes').select('to_user,action,created_at').eq('from_user', user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('matches').select('user_a,user_b').eq('is_active', true).or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
      supabase.from('blocks').select('blocker_id,blocked_id').or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`),
    ])
    if (incomingError) throw incomingError
    if (outgoingError) throw outgoingError
    if (matchesError) throw matchesError
    if (blockError) throw blockError
    const blockedUsers = new Set((blockRows || []).map((b: any) => b.blocker_id === user.id ? b.blocked_id : b.blocker_id))
    const matchedUsers = new Set((matches || []).map((m: any) => m.user_a === user.id ? m.user_b : m.user_a))
    const incomingItems = await Promise.all((incoming || []).filter((item: any) => !blockedUsers.has(item.from_user)).map(async (item: any) => {
      const row = await profileRow(item.from_user)
      if (!row) return null
      const p = await mapProfile(row)
      return { userId: p._id, name: p.name, age: p.age, city: p.city, avatarUrl: p.avatarUrl, bio: p.showBio ? p.bio : '', action: item.action, at: item.created_at }
    }))
    const outgoingItems = await Promise.all((outgoing || []).filter((item: any) => !blockedUsers.has(item.to_user)).map(async (item: any) => {
      const row = await profileRow(item.to_user)
      if (!row) return null
      const p = await mapProfile(row)
      return { userId: p._id, name: p.name, age: p.age, city: p.city, avatarUrl: p.avatarUrl, action: item.action, matched: matchedUsers.has(item.to_user), at: item.created_at }
    }))
    return ok({ incoming: incomingItems.filter(Boolean), outgoing: outgoingItems.filter(Boolean) })
  }
  if (path === 'safety.listBlocks') {
    const user = await currentUser()
    const { data: rows, error } = await supabase.from('blocks').select('blocker_id,blocked_id,created_at')
      .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`).order('created_at', { ascending: false })
    if (error) throw error
    const grouped = new Map<string, any>()
    for (const b of rows || []) {
      const otherId = b.blocker_id === user.id ? b.blocked_id : b.blocker_id
      const item = grouped.get(otherId) || { userId: otherId, blockedByMe: false, blockedMe: false, createdAt: b.created_at }
      if (b.blocker_id === user.id) item.blockedByMe = true
      else item.blockedMe = true
      grouped.set(otherId, item)
    }
    const items = await Promise.all([...grouped.values()].map(async (item: any) => {
      const row = await profileRow(item.userId)
      if (!row) return null
      const p = await mapProfile(row)
      return { ...item, name: p.name, age: p.age, city: p.city, avatarUrl: p.avatarUrl }
    }))
    const clean = items.filter(Boolean)
    return ok({ items: clean, blockedByMe: clean.filter((x: any) => x.blockedByMe), blockedMe: clean.filter((x: any) => x.blockedMe) })
  }
  if (path === 'billing.getPaymentInfo') {
    const { data, error } = await supabase.from('subscription_plans').select('id,name,price_iqd,duration_days')
      .eq('is_active', true).in('id', [2, 3]).order('duration_days')
    if (error) throw error
    return {
      chatRequiresSubscription: true,
      plans: (data || []).map((p: any) => ({
        id: p.id === 2 ? 'm1' : 'm3',
        label: p.name,
        months: Math.round(p.duration_days / 30),
        priceIQD: p.price_iqd,
      })),
      qiCardNumber: null, qiCardHolder: null, qiQrUrl: QR_URL,
    }
  }
  if (path === 'billing.getStatus') {
    const user = await currentUser()
    const { data: subs, error: subError } = await supabase.from('subscriptions').select('ends_at')
      .eq('user_id', user.id).eq('is_active', true).gt('ends_at', new Date().toISOString())
      .order('ends_at', { ascending: false }).limit(1)
    if (subError) throw subError
    const { data: pending, error: payError } = await supabase.from('payments').select('id')
      .eq('user_id', user.id).eq('status', 'pending').limit(1)
    if (payError) throw payError
    return ok({
      active: !!subs?.length,
      expiresAt: subs?.[0]?.ends_at ? new Date(subs[0].ends_at).getTime() : null,
      hasPendingRequest: !!pending?.length,
    })
  }
  if (path === 'chat.listMine') {
    const user = await currentUser()
    const { data, error } = await supabase.from('app_conversations').select('*')
      .or(`user_low.eq.${user.id},user_high.eq.${user.id}`).order('last_message_at', { ascending: false }).limit(50)
    if (error) throw error
    const items = await Promise.all((data || []).map(async (c: any) => {
      const unlocked = await supabase.rpc('app_conversation_is_unlocked', { target_conversation: c.id })
      if (unlocked.error) throw unlocked.error
      const mineLow = c.user_low === user.id
      return {
        conversationId: c.id,
        otherName: mineLow ? c.name_high : c.name_low,
        lastMessagePreview: unlocked.data ? c.last_message_preview : '',
        lastMessageAt: new Date(c.last_message_at).getTime(),
        locked: !unlocked.data,
      }
    }))
    return ok({ items })
  }
  if (path === 'chat.getConversation') {
    const user = await currentUser()
    const { data: c, error } = await supabase.from('app_conversations').select('*').eq('id', args.conversationId).maybeSingle()
    if (error) throw error
    if (!c || (c.user_low !== user.id && c.user_high !== user.id)) return fail('NOT_FOUND', 'المحادثة غير موجودة.')
    const otherUserId = c.user_low === user.id ? c.user_high : c.user_low
    const unlocked = await supabase.rpc('app_conversation_is_unlocked', { target_conversation: c.id })
    if (unlocked.error) throw unlocked.error
    if (!unlocked.data) return fail('SUBSCRIPTION_REQUIRED', 'انتهى اشتراك صاحب بدء المحادثة، لذلك توقفت المحادثة للطرفين. جدّد الاشتراك لبدء محادثات جديدة.')
    const { data: messages, error: messageError } = await supabase.from('app_messages').select('*')
      .eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(200)
    if (messageError) throw messageError
    return ok({
      otherUserId, otherName: c.user_low === user.id ? c.name_high : c.name_low,
      messages: (messages || []).reverse().map((m: any) => ({
        id: m.id, mine: m.sender_id === user.id, text: m.body, at: new Date(m.created_at).getTime(),
      })),
    })
  }
  if (path === 'chat.getOtherProfile') {
    const user = await currentUser()
    const { data: c, error } = await supabase.from('app_conversations').select('*').eq('id', args.conversationId).maybeSingle()
    if (error) throw error
    if (!c || (c.user_low !== user.id && c.user_high !== user.id)) return fail('NOT_FOUND', 'الملف غير متاح.')
    const otherId = c.user_low === user.id ? c.user_high : c.user_low
    const row = await profileRow(otherId)
    if (!row) return fail('NOT_FOUND', 'الملف غير متاح.')
    const p = await mapProfile(row)
    return {
      name: p.name, age: p.age, city: p.city, avatarUrl: p.avatarUrl,
      education: p.showEducation ? p.education : null,
      job: p.showJob ? p.job : null,
      goal: p.showGoal ? (p.goal === 'marriage' ? 'زواج' : 'تعارف') : null,
      interests: p.showInterests ? p.interests : [],
      bio: p.showBio ? p.bio : null,
    }
  }
  if (path === 'billing.listPending') {
    const user = await currentUser()
    const { data: me, error: meError } = await supabase.from('users').select('role,status').eq('id', user.id).maybeSingle()
    if (meError) throw meError
    if (me?.role !== 'admin' || me.status !== 'active') return fail('FORBIDDEN', 'هذه الصفحة للمشرف فقط.')
    const { data: payments, error } = await supabase.from('payments').select('*').eq('status', 'pending').order('created_at', { ascending: true }).limit(50)
    if (error) throw error
    const ids = [...new Set((payments || []).map((p: any) => p.user_id))]
    const [{ data: profiles, error: profileError }, { data: users, error: usersError }, { data: plans, error: plansError }] = await Promise.all([
      supabase.from('profiles').select('user_id,display_name').in('user_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('users').select('id,email').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('subscription_plans').select('id,name,price_iqd'),
    ])
    if (profileError) throw profileError
    if (usersError) throw usersError
    if (plansError) throw plansError
    const items = await Promise.all((payments || []).map(async (p: any) => {
      const receipt = p.receipt_path
        ? await supabase.storage.from('payment-receipts').createSignedUrl(p.receipt_path, 600)
        : { data: null, error: null }
      return {
        requestId: p.id,
        email: users?.find((u: any) => u.id === p.user_id)?.email ?? '',
        name: profiles?.find((x: any) => x.user_id === p.user_id)?.display_name ?? '',
        planLabel: plans?.find((x: any) => x.id === p.plan_id)?.name ?? 'اشتراك',
        priceIQD: p.amount_iqd,
        payerName: p.payer_name ?? '',
        reference: p.reference ?? '',
        receiptUrl: receipt.data?.signedUrl ?? null,
        createdAt: new Date(p.created_at).getTime(),
      }
    }))
    return ok({ items })
  }
  if (path === 'admin.listOpenReports') {
    const user = await currentUser()
    const { data: me, error: meError } = await supabase.from('users').select('role,status').eq('id', user.id).maybeSingle()
    if (meError) throw meError
    if (me?.role !== 'admin' || me.status !== 'active') return fail('FORBIDDEN', 'هذه الصفحة للمشرف فقط.')
    const { data: reports, error } = await supabase.from('reports').select('*').eq('status', 'open').order('created_at', { ascending: true }).limit(50)
    if (error) throw error
    const ids = [...new Set((reports || []).map((r: any) => r.reported_id))]
    const [{ data: profiles, error: pError }, { data: users, error: uError }] = await Promise.all([
      supabase.from('profiles').select('user_id,display_name').in('user_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('users').select('id,status').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']),
    ])
    if (pError) throw pError
    if (uError) throw uError
    return ok({ items: (reports || []).map((r: any) => ({
      reportId: r.id, reportedUserId: r.reported_id,
      reportedName: profiles?.find((p: any) => p.user_id === r.reported_id)?.display_name ?? 'غير معروف',
      reportedSuspended: ['suspended','banned'].includes(users?.find((u: any) => u.id === r.reported_id)?.status),
      reason: REPORT_REASON_FROM_DB[r.reason] ?? r.reason, details: r.details ?? '',
      createdAt: new Date(r.created_at).getTime(),
    })) })
  }
  throw new Error(`Unknown query: ${path}`)
}

async function mutateApi(path: string, args: AnyArgs = {}): Promise<any> {
  if (path === 'identity.review') {
    const user = await currentUser()
    const { data: me, error: meError } = await supabase.from('users').select('role,status').eq('id', user.id).maybeSingle()
    if (meError) throw meError
    if (me?.role !== 'admin' || me.status !== 'active') return fail('FORBIDDEN', 'هذه الصفحة للمشرف فقط.')
    if (!['approved', 'rejected'].includes(args.status)) return fail('BAD_STATUS', 'حالة المراجعة غير صحيحة.')
    const { data: verification, error: verificationError } = await supabase.from('identity_verifications')
      .update({ status: args.status, admin_note: String(args.note || '').slice(0, 500), reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq('id', args.verificationId).eq('status', 'pending').select('user_id').single()
    if (verificationError) throw verificationError
    const { error: profileError } = await supabase.rpc('admin_set_profile_verified', { target_user: verification.user_id, verified: args.status === 'approved' })
    if (profileError) throw profileError
    return ok()
  }
  if (path === 'profiles.upsertMine') {
    const user = await currentUser()
    const name = String(args.name ?? '').trim()
    const birthDate = String(args.birthDate ?? '')
    const birth = new Date(`${birthDate}T00:00:00`)
    const birthParts = birthDate.split('-').map(Number)
    const exactBirthDate = birthParts.length === 3 && birth.getFullYear() === birthParts[0] && birth.getMonth() + 1 === birthParts[1] && birth.getDate() === birthParts[2]
    const today = new Date()
    const todayLocal = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-')
    let age = today.getFullYear() - birth.getFullYear()
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--
    const bio = String(args.bio ?? '').trim()
    if (!args.confirmed) return fail('NOT_CONFIRMED', 'لازم تؤكد أنك مقيم في العراق وعمرك 18 فأكثر.')
    if (name.length < 1 || name.length > 30) return fail('BAD_NAME', 'الاسم لازم يكون بين 1 و30 حرف.')
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(birthDate) || !exactBirthDate || Number.isNaN(birth.getTime()) || birthDate > todayLocal || age < 18 || age > 70) return fail('BAD_AGE', 'أدخل تاريخ ميلاد صحيحاً، ويجب أن يكون عمرك بين 18 و70 سنة.')
    if (bio.length > 300) return fail('BAD_BIO', 'النبذة لازم تكون أقل من 300 حرف.')
    if (!Object.hasOwn(EDUCATION_TO_DB, args.education)) return fail('BAD_EDUCATION', 'اختر المستوى الدراسي من القائمة.')
    if (!Number.isInteger(args.minAge) || !Number.isInteger(args.maxAge) || args.minAge < 18 || args.maxAge < args.minAge || args.maxAge > 80) return fail('BAD_RANGE', 'نطاق العمر المطلوب غير صحيح.')
    const { error } = await supabase.from('profiles').upsert({
      user_id: user.id, display_name: name, gender: args.gender, birth_date: birthDate,
      city: args.city, education: EDUCATION_TO_DB[args.education],
      job_title: String(args.job ?? '').trim() || null,
      relationship_goal: args.goal, about_me: bio, interests: [...new Set(args.interests || [])],
      min_age: args.minAge, max_age: args.maxAge, same_city_only: !!args.sameCityOnly,
      show_interests: !!args.showInterests, show_bio: !!args.showBio, show_job: !!args.showJob,
      show_education: !!args.showEducation, show_goal: !!args.showGoal, is_visible: true,
    }, { onConflict: 'user_id' })
    if (error) throw error
    return ok()
  }
  if (path === 'profiles.generateAvatarUploadUrl') {
    const user = await currentUser()
    return `${user.id}/${crypto.randomUUID()}`
  }
  if (path === 'profiles.saveMyAvatar') {
    const user = await currentUser()
    const { error } = await supabase.from('profiles').update({ avatar_path: args.storageId }).eq('user_id', user.id)
    if (error) throw error
    return ok()
  }
  if (path === 'likes.respond') {
    const user = await currentUser()
    if (user.id === args.otherUserId) return fail('SELF', 'ما تكدر تختار نفسك.')
    if (!['like', 'pass', 'super_like'].includes(args.action)) return fail('BAD_ACTION', 'اختيار غير صحيح.')
    const [mine, other] = await Promise.all([profileRow(user.id), profileRow(args.otherUserId)])
    if (!other || !mine) return fail('NOT_FOUND', 'هذا الملف غير موجود.')
    if (mine.gender === other.gender) return fail('NOT_ALLOWED', 'الإعجاب متاح للملفات المتوافقة فقط.')
    const { data: blockedPair, error: blockedError } = await supabase.from('blocks').select('blocker_id').or(`and(blocker_id.eq.${user.id},blocked_id.eq.${args.otherUserId}),and(blocker_id.eq.${args.otherUserId},blocked_id.eq.${user.id})`).limit(1)
    if (blockedError) throw blockedError
    if (blockedPair?.length) return fail('BLOCKED', 'لا يمكن الإعجاب بهذا الحساب بسبب وجود حظر بينكما.')
    const { error } = await supabase.from('likes').upsert({
      from_user: user.id, to_user: args.otherUserId, action: args.action,
    }, { onConflict: 'from_user,to_user' })
    if (error) throw error
    if (args.action === 'pass') return ok({ matched: false })
    const [low, high] = [user.id, args.otherUserId].sort()
    const { data: match, error: matchError } = await supabase.from('matches').select('id')
      .eq('user_a', low).eq('user_b', high).eq('is_active', true).maybeSingle()
    if (matchError) throw matchError
    return ok({ matched: !!match, matchId: match?.id ?? null })
  }
  if (path === 'chat.startConversation') {
    const user = await currentUser()
    if (user.id === args.otherUserId) return fail('SELF', 'ما تكدر تحادث نفسك.')
    const [mineRow, otherRow] = await Promise.all([profileRow(user.id), profileRow(args.otherUserId)])
    if (!mineRow || !otherRow) return fail('NOT_FOUND', 'هذا المستخدم غير موجود.')
    const mine = await mapProfile(mineRow, true)
    const other = await mapProfile(otherRow)
    if (mine.gender === other.gender || mine.suspended || other.suspended) return fail('NOT_ALLOWED', 'لا يمكن بدء المحادثة.')
    const { data: blockedPair, error: blockedError } = await supabase.from('blocks').select('blocker_id').or(`and(blocker_id.eq.${user.id},blocked_id.eq.${args.otherUserId}),and(blocker_id.eq.${args.otherUserId},blocked_id.eq.${user.id})`).limit(1)
    if (blockedError) throw blockedError
    if (blockedPair?.length) return fail('BLOCKED', 'لا يمكن فتح المحادثة لأن أحد الطرفين حظر الآخر.')
    const [low, high] = [user.id, args.otherUserId].sort()
    const { data: mutualMatch, error: matchError } = await supabase.from('matches').select('id')
      .eq('user_a', low).eq('user_b', high).eq('is_active', true).maybeSingle()
    if (matchError) throw matchError
    if (!mutualMatch && !(await subscriptionActive(user.id))) return fail('SUBSCRIPTION_REQUIRED', 'لازم يصير إعجاب متبادل حتى تفتح المحادثة مجاناً، أو تفعّل اشتراكك.')
    const { data: existing, error: lookupError } = await supabase.from('app_conversations').select('id').eq('user_low', low).eq('user_high', high).maybeSingle()
    if (lookupError) throw lookupError
    if (existing) return ok({ conversationId: existing.id })
    const { data, error } = await supabase.from('app_conversations').insert({
      user_low: low, user_high: high, initiator_id: user.id,
      name_low: low === user.id ? mine.name : other.name,
      name_high: high === user.id ? mine.name : other.name,
    }).select('id').single()
    if (error) {
      if (error.code === '23505') {
        const retry = await supabase.from('app_conversations').select('id').eq('user_low', low).eq('user_high', high).single()
        if (retry.error) throw retry.error
        return ok({ conversationId: retry.data.id })
      }
      throw error
    }
    return ok({ conversationId: data.id })
  }
  if (path === 'chat.sendMessage') {
    const user = await currentUser()
    const text = String(args.text ?? '').trim()
    if (!text) return fail('EMPTY', 'اكتب رسالة أولاً.')
    if (text.length > 1000) return fail('TOO_LONG', 'الرسالة طويلة جداً.')
    const { data: conversation, error: conversationError } = await supabase.from('app_conversations').select('user_low,user_high').eq('id', args.conversationId).maybeSingle()
    if (conversationError) throw conversationError
    if (!conversation || (conversation.user_low !== user.id && conversation.user_high !== user.id)) return fail('NOT_FOUND', 'المحادثة غير موجودة.')
    const otherId = conversation.user_low === user.id ? conversation.user_high : conversation.user_low
    const { data: blockedPair, error: blockedError } = await supabase.from('blocks').select('blocker_id').or(`and(blocker_id.eq.${user.id},blocked_id.eq.${otherId}),and(blocker_id.eq.${otherId},blocked_id.eq.${user.id})`).limit(1)
    if (blockedError) throw blockedError
    if (blockedPair?.length) return fail('BLOCKED', 'لا يمكن إرسال رسائل بسبب وجود حظر بينكما.')
    const { error } = await supabase.from('app_messages').insert({
      conversation_id: args.conversationId, sender_id: user.id, body: text,
    })
    if (error) {
      if (error.message.includes('row-level security')) return fail('SUBSCRIPTION_REQUIRED', 'الاشتراك غير فعال أو المحادثة غير متاحة.')
      throw error
    }
    return ok()
  }
  if (path === 'safety.blockUser') {
    const user = await currentUser()
    if (user.id === args.otherUserId) return fail('SELF', 'ما تكدر تحظر نفسك.')
    const { error } = await supabase.from('blocks').upsert({
      blocker_id: user.id, blocked_id: args.otherUserId,
    }, { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true })
    if (error) throw error
    return ok()
  }
  if (path === 'safety.unblockUser') {
    const user = await currentUser()
    const { error } = await supabase.from('blocks').delete().eq('blocker_id', user.id).eq('blocked_id', args.otherUserId)
    if (error) throw error
    return ok()
  }
  if (path === 'safety.reportUser') {
    const user = await currentUser()
    if (user.id === args.otherUserId) return fail('SELF', 'ما تكدر تبلّغ عن نفسك.')
    const reason = REPORT_REASON_TO_DB[args.reason]
    if (!reason) return fail('BAD_REASON', 'اختر سبب البلاغ من القائمة.')
    const details = String(args.details ?? '').trim()
    if (details.length > 500) return fail('TOO_LONG', 'التفاصيل طويلة جداً.')
    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id, reported_id: args.otherUserId, reason, details, status: 'open',
    })
    if (error) throw error
    await supabase.from('blocks').upsert({ blocker_id: user.id, blocked_id: args.otherUserId },
      { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true })
    return ok()
  }
  if (path === 'billing.createRequest') {
    const user = await currentUser()
    const planId = args.planId === 'm1' ? 2 : args.planId === 'm3' ? 3 : null
    if (!planId) return fail('BAD_PLAN', 'اختر باقة من القائمة.')
    const payerName = String(args.payerName ?? '').trim()
    const reference = String(args.reference ?? '').trim()
    if (payerName.length < 2 || payerName.length > 60) return fail('BAD_NAME', 'اكتب اسم صاحب التحويل.')
    if (reference.length < 3 || reference.length > 60) return fail('BAD_REFERENCE', 'اكتب رقم العملية.')
    const { data: plan, error: planError } = await supabase.from('subscription_plans').select('price_iqd').eq('id', planId).eq('is_active', true).single()
    if (planError) throw planError
    const { error } = await supabase.from('payments').insert({
      user_id: user.id, plan_id: planId, amount_iqd: plan.price_iqd,
      method: 'qi_card', payer_name: payerName, reference,
      receipt_path: args.receiptPath ?? null, status: 'pending',
    })
    if (error) {
      if (error.code === '23505') return fail('PENDING_EXISTS', 'عندك طلب قيد المراجعة، انتظر تأكيده.')
      throw error
    }
    return ok()
  }
  if (path === 'billing.confirmRequest' || path === 'billing.rejectRequest') {
    const fn = path === 'billing.confirmRequest' ? 'admin_confirm_payment' : 'admin_reject_payment'
    const { error } = await supabase.rpc(fn, { target_payment: args.requestId })
    if (error) throw error
    return ok()
  }
  if (path === 'admin.suspendUser') {
    const user = await currentUser()
    const { data: report, error: reportError } = await supabase.from('reports').select('reported_id').eq('id', args.reportId).single()
    if (reportError) throw reportError
    const { error: userError } = await supabase.from('users').update({ status: 'suspended' }).eq('id', report.reported_id)
    if (userError) throw userError
    const { error } = await supabase.from('reports').update({ status: 'resolved', handled_by: user.id, resolved_at: new Date().toISOString() }).eq('id', args.reportId)
    if (error) throw error
    return ok()
  }
  if (path === 'admin.dismissReport') {
    const user = await currentUser()
    const { error } = await supabase.from('reports').update({
      status: 'dismissed', handled_by: user.id, resolved_at: new Date().toISOString(),
    }).eq('id', args.reportId)
    if (error) throw error
    return ok()
  }
  throw new Error(`Unknown mutation: ${path}`)
}

function pathOf(reference: any) {
  return typeof reference === 'string' ? reference : String(reference)
}
export function useQuery(reference: any, args: AnyArgs | 'skip' = {}) {
  const path = pathOf(reference)
  const argsKey = useMemo(() => args === 'skip' ? 'skip' : JSON.stringify(args ?? {}), [args])
  const [value, setValue] = useState<any>(undefined)
  useEffect(() => {
    let alive = true
    if (argsKey === 'skip') { setValue(undefined); return }
    const refresh = () => {
      queryApi(path, args as AnyArgs).then((result) => { if (alive) setValue(result) })
        .catch((error) => { if (alive) setValue(fail('ERROR', error instanceof Error ? error.message : 'تعذر تحميل البيانات.')) })
    }
    setValue(undefined)
    refresh()
    window.addEventListener('supabase:refresh', refresh)
    let channel: ReturnType<typeof supabase.channel> | null = null
    if (path.startsWith('chat.')) {
      channel = supabase.channel(`naseeb-${path}-${crypto.randomUUID()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'app_messages' }, refresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'app_conversations' }, refresh)
        .subscribe()
    }
    return () => {
      alive = false
      window.removeEventListener('supabase:refresh', refresh)
      if (channel) void supabase.removeChannel(channel)
    }
  }, [path, argsKey])
  return value
}
export function useMutation(reference: any) {
  const path = pathOf(reference)
  return useCallback(async (args: AnyArgs = {}) => {
    const result = await mutateApi(path, args)
    if (result?.ok && typeof window !== 'undefined') window.dispatchEvent(new Event('supabase:refresh'))
    return result
  }, [path])
}
