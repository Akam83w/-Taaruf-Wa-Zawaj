import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { useAuthActions } from '@convex-dev/auth/react'
import { api } from '../../convex/_generated/api'
import { ProfileForm } from '@/components/profile-form'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/app/profile')({
  component: ProfilePage,
})

type ProfileSection = 'home' | 'details' | 'edit' | 'settings'

function ProfilePage() {
  const profile = useQuery(api.profiles.getMine)
  const user = useQuery(api.users.currentLoggedInUser)
  const { signOut } = useAuthActions()
  const generateAvatarUploadUrl = useMutation(api.profiles.generateAvatarUploadUrl)
  const saveMyAvatar = useMutation(api.profiles.saveMyAvatar)
  const [section, setSection] = useState<ProfileSection>('home')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)

  async function uploadAvatar(file?: File) {
    if (!file) return
    setAvatarError(null)
    if (!file.type.startsWith('image/')) {
      setAvatarError('اختار ملف صورة فقط.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('حجم الصورة لازم يكون 5 ميغابايت أو أقل.')
      return
    }
    setAvatarLoading(true)
    try {
      const uploadUrl = await generateAvatarUploadUrl({})
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      if (!response.ok) throw new Error('فشل رفع الصورة، حاول مرة ثانية.')
      const result = (await response.json()) as { storageId?: string }
      if (!result.storageId) throw new Error('ما وصلنا معرّف الصورة من خدمة التخزين.')
      const saved = await saveMyAvatar({ storageId: result.storageId as never })
      if (!saved.ok) throw new Error(saved.message)
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : 'تعذر رفع الصورة.')
    } finally {
      setAvatarLoading(false)
    }
  }

  if (profile === undefined || user === undefined) {
    return <p className="text-center text-muted-foreground">جاري التحميل...</p>
  }
  if (profile === null) return null

  const avatar = (
    <div className="mx-auto flex size-24 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-primary/10 text-3xl font-extrabold text-primary">
      {profile.avatarUrl ? (
        <img src={profile.avatarUrl} alt="صورة الملف الشخصي" className="size-full object-cover" />
      ) : (
        profile.name.charAt(0)
      )}
    </div>
  )

  const backButton = (
    <Button type="button" variant="ghost" onClick={() => setSection('home')}>
      ← رجوع إلى حسابي
    </Button>
  )

  if (section === 'edit') {
    return (
      <section className="space-y-4">
        {backButton}
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          {avatar}
          <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            {avatarLoading ? 'جاري رفع الصورة...' : profile.avatarUrl ? 'تغيير صورة الملف الشخصي' : 'تحميل صورة للملف الشخصي'}
            <input type="file" accept="image/*" className="sr-only" disabled={avatarLoading} onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              void uploadAvatar(file)
              event.currentTarget.value = ''
            }} />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">صورة بصيغة JPG أو PNG أو WebP، بحد أقصى 5 ميغابايت</p>
          {avatarError && <p role="alert" className="mt-3 text-sm text-destructive">{avatarError}</p>}
        </div>
        <ProfileForm
          initial={{
            name: profile.name,
            gender: profile.gender,
            age: profile.age,
            city: profile.city,
            education: profile.education,
            job: profile.job,
            goal: profile.goal,
            interests: profile.interests,
            bio: profile.bio,
            minAge: profile.minAge,
            maxAge: profile.maxAge,
            sameCityOnly: profile.sameCityOnly,
            showInterests: profile.showInterests,
            showBio: profile.showBio,
            showJob: profile.showJob,
            showEducation: profile.showEducation,
            showGoal: profile.showGoal,
          }}
          submitLabel="حفظ التعديلات"
          onSaved={() => setSection('home')}
        />
      </section>
    )
  }

  if (section === 'settings') {
    return (
      <section className="space-y-4">
        {backButton}
        <h1 className="text-2xl font-extrabold">الإعدادات</h1>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">البريد الإلكتروني</p>
          <p dir="ltr" className="mt-1 break-all text-sm font-medium">{user?.email || 'غير متوفر'}</p>
        </div>
        <Button variant="outline" className="w-full" onClick={() => void signOut()}>
          تسجيل الخروج
        </Button>
      </section>
    )
  }

  const menuItems = [
    { title: 'تعديل معلوماتي', description: 'تحديث بياناتك واهتماماتك وصورة ملفك الشخصي', icon: '✏️', target: 'edit' as const },
    { title: 'الإعدادات', description: 'إعدادات الحساب والبريد الإلكتروني', icon: '⚙️', target: 'settings' as const },
  ]

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 text-center">
        {avatar}
        <h1 className="mt-3 text-xl font-extrabold">{profile.name}</h1>
        <div className="mt-2 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground">نبذة عني</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio || 'لا توجد نبذة حالياً'}</p>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${profile.showBio === true ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-secondary text-muted-foreground'}`}>
            {profile.showBio === true ? 'ظهور للعام' : 'أنا فقط'}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">ملفك الشخصي في نصيب</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {[
          { label: 'الاسم', value: profile.name, visible: true },
          { label: 'الجنس', value: profile.gender === 'male' ? 'ذكر' : 'أنثى', visible: true },
          { label: 'العمر', value: `${profile.age} سنة`, visible: true },
          { label: 'المحافظة / المدينة', value: profile.city, visible: true },
          { label: 'المستوى الدراسي', value: profile.education || 'غير محدد', visible: profile.showEducation === true },
          { label: 'العمل', value: profile.job || 'غير محدد', visible: profile.showJob === true },
          { label: 'الهدف', value: profile.goal === 'marriage' ? 'زواج' : 'تعارف', visible: profile.showGoal === true },
          { label: 'الاهتمامات', value: profile.interests.length ? profile.interests.join('، ') : 'لم تُحدد', visible: profile.showInterests === true },
        ].map((row) => (
          <div key={row.label} className="flex flex-col gap-2 border-b border-border p-4 last:border-0">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{row.label}</span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${row.visible ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-secondary text-muted-foreground'}`}>
                {row.visible ? 'ظهور للعام' : 'أنا فقط'}
              </span>
            </div>
            <span className="text-sm leading-relaxed text-foreground">{row.value}</span>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {menuItems.map((item) => (
          <button
            key={item.target}
            type="button"
            onClick={() => setSection(item.target)}
            className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-right transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-2xl" aria-hidden="true">{item.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{item.title}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{item.description}</span>
            </span>
            <span className="text-lg text-muted-foreground" aria-hidden="true">‹</span>
          </button>
        ))}
      </div>
    </section>
  )
}
