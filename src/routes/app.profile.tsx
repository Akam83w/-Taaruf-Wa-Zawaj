import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@/lib/supabase-react'
import { useAuthActions } from '@/lib/supabase-auth'
import { api } from '@/lib/api-ref'
import { ProfileForm } from '@/components/profile-form'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { useLanguage, type AppLanguage, translateOption } from '@/lib/i18n'

export const Route = createFileRoute('/app/profile')({
  component: ProfilePage,
})

type ProfileSection = 'home' | 'details' | 'edit' | 'settings'

function ProfilePage() {
  const { t, language, setLanguage } = useLanguage()
  const profile = useQuery(api.profiles.getMine)
  const user = useQuery(api.users.currentLoggedInUser)
  const { signOut } = useAuthActions()
  const generateAvatarUploadUrl = useMutation(api.profiles.generateAvatarUploadUrl)
  const saveMyAvatar = useMutation(api.profiles.saveMyAvatar)
  const [section, setSection] = useState<ProfileSection>('home')
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)

  async function uploadAvatar(file?: File) {
    if (!file) return
    setAvatarError(null)
    if (!file.type.startsWith('image/')) {
      setAvatarError((language === 'en' ? 'Choose an image file only.' : language === 'ku' ? 'تەنها وێنە هەڵبژێرە.' : 'اختار ملف صورة فقط.'))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError((language === 'en' ? 'Image must be 5 MB or smaller.' : language === 'ku' ? 'قەبارەی وێنە دەبێت ٥ مێگابایت یان کەمتر بێت.' : 'حجم الصورة لازم يكون 5 ميغابايت أو أقل.'))
      return
    }
    setAvatarLoading(true)
    try {
      const storagePath = await generateAvatarUploadUrl({})
      const { error: uploadError } = await supabase.storage.from('profile-photos').upload(storagePath, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '3600',
      })
      if (uploadError) throw uploadError
      const saved = await saveMyAvatar({ storageId: storagePath })
      if (!saved.ok) throw new Error(saved.message)
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : (language === 'en' ? 'Could not upload the image.' : language === 'ku' ? 'نەتوانرا وێنەکە بار بکرێت.' : 'تعذر رفع الصورة.'))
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
      ← {t('backProfile')}
    </Button>
  )

  if (section === 'edit') {
    return (
      <section className="space-y-4">
        {backButton}
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          {avatar}
          <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            {avatarLoading ? (language === 'en' ? 'Uploading photo...' : language === 'ku' ? 'وێنە بار دەکرێت...' : 'جاري رفع الصورة...') : profile.avatarUrl ? t('changePhoto') : t('uploadPhoto')}
            <input type="file" accept="image/*" className="sr-only" disabled={avatarLoading} onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              void uploadAvatar(file)
              event.currentTarget.value = ''
            }} />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">{t('photoHint')}</p>
          {avatarError && <p role="alert" className="mt-3 text-sm text-destructive">{avatarError}</p>}
        </div>
        <ProfileForm
          initial={{
            name: profile.name,
            gender: profile.gender,
            age: profile.age,
            birthDate: profile.birthDate,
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
          submitLabel={t('save')}
          onSaved={() => setSection('home')}
        />
      </section>
    )
  }

  if (section === 'settings') {
    return (
      <section className="space-y-4">
        {backButton}
        <h1 className="text-2xl font-extrabold">{t('settings')}</h1>
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <label htmlFor="app-language" className="block text-sm font-bold">{t('language')}</label>
          <select id="app-language" value={language} onChange={(event) => setLanguage(event.target.value as AppLanguage)} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm">
            <option value="ar">{t('arabic')}</option><option value="ku">{t('kurdish')}</option><option value="en">{t('english')}</option>
          </select>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t('email')}</p>
          <p dir="ltr" className="mt-1 break-all text-sm font-medium">{user?.email || 'غير متوفر'}</p>
        </div>
        <a href="/app/verification" className="block rounded-xl border border-border p-3 text-sm font-semibold text-primary underline">التحقق من العمر والهوية</a>
        <div className="flex gap-4 text-sm"><a href="/terms" className="text-primary underline">شروط الاستخدام</a><a href="/privacy" className="text-primary underline">سياسة الخصوصية</a></div>
        {accountError && <p role="alert" className="text-sm text-destructive">{accountError}</p>}
        <Button variant="destructive" className="w-full" disabled={deleting} onClick={async () => {
          if (!window.confirm('سيؤدي هذا إلى حذف حسابك وملفك ومحادثاتك وبياناتك نهائياً. هل تريد المتابعة؟')) return
          setDeleting(true); setAccountError(null)
          try {
            const { error } = await supabase.functions.invoke('delete-account', { body: {} })
            if (error) throw error
            await supabase.auth.signOut({ scope: 'local' })
            window.location.href = '/'
          } catch (e) {
            setAccountError(e instanceof Error ? e.message : 'تعذر حذف الحساب.')
            setDeleting(false)
          }
        }}>{deleting ? 'جارٍ حذف الحساب...' : 'حذف حسابي نهائياً'}</Button>
        <Button variant="outline" className="w-full" onClick={() => void signOut()}>
          {t('logout')}
        </Button>
      </section>
    )
  }

  const menuItems = [
    { title: t('editProfile'), description: t('completeProfile'), icon: '✏️', target: 'edit' as const },
    { title: t('settings'), description: t('accountSettings'), icon: '⚙️', target: 'settings' as const },
  ]

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 text-center">
        {avatar}
        <h1 className="mt-3 text-xl font-extrabold">{profile.name}</h1>
        <div className="mt-2 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground">{t('aboutMe')}</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio || t('noBio')}</p>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${profile.showBio === true ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-secondary text-muted-foreground'}`}>
            {profile.showBio === true ? t('public') : t('private')}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t('profileTitle')}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {[
          { label: t('firstName'), value: profile.name, visible: true },
          { label: t('gender'), value: profile.gender === 'male' ? t('male') : t('female'), visible: true },
          { label: t('age'), value: `${profile.age}`, visible: true },
          { label: 'التحقق من الهوية', value: profile.verified ? 'موثّق' : 'غير موثّق', visible: profile.verified === true },
          { label: t('city'), value: translateOption(profile.city, language), visible: true },
          { label: t('education'), value: translateOption(profile.education || 'غير محدد', language), visible: profile.showEducation === true },
          { label: t('job'), value: profile.job || 'غير محدد', visible: profile.showJob === true },
          { label: t('goalLabel'), value: profile.goal === 'marriage' ? t('marriage') : t('acquaintance'), visible: profile.showGoal === true },
          { label: t('interests'), value: profile.interests.length ? profile.interests.map((i) => translateOption(i, language)).join(language === 'en' ? ', ' : '، ') : '—', visible: profile.showInterests === true },
        ].map((row) => (
          <div key={row.label} className="flex flex-col gap-2 border-b border-border p-4 last:border-0">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{row.label}</span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${row.visible ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-secondary text-muted-foreground'}`}>
                {row.visible ? t('public') : t('private')}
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
