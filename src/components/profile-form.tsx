import { useState } from 'react'
import { useLanguage, translateOption } from '@/lib/i18n'
import { useMutation } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  IRAQ_CITIES,
  EDUCATION,
  INTERESTS,
} from '@/lib/matching'
import type { Gender, Goal } from '@/lib/matching'

export interface ProfileInitial {
  name: string
  gender: Gender
  age: number
  birthDate: string
  city: string
  education: string
  job: string
  goal: Goal
  interests: string[]
  bio: string
  minAge: number
  maxAge: number
  sameCityOnly: boolean
  showInterests?: boolean
  showBio?: boolean
  showJob?: boolean
  showEducation?: boolean
  showGoal?: boolean
}

interface FormState {
  name: string
  gender: Gender | ''
  birthDate: string
  city: string
  education: string
  job: string
  goal: Goal | ''
  interests: string[]
  bio: string
  minAge: string
  maxAge: string
  sameCityOnly: boolean
  showInterests: boolean
  showBio: boolean
  showJob: boolean
  showEducation: boolean
  showGoal: boolean
  confirmed: boolean
}

function initialState(p?: ProfileInitial): FormState {
  if (!p) {
    return {
      name: '',
      gender: '',
      birthDate: '',
      city: '',
      education: '',
      job: '',
      goal: '',
      interests: [],
      bio: '',
      minAge: '20',
      maxAge: '40',
      sameCityOnly: false,
      showInterests: false,
      showBio: false,
      showJob: false,
      showEducation: false,
      showGoal: false,
      confirmed: false,
    }
  }
  return {
    name: p.name,
    gender: p.gender,
    birthDate: p.birthDate,
    city: p.city,
    education: p.education,
    job: p.job === 'غير محدد' ? '' : p.job,
    goal: p.goal,
    interests: p.interests,
    bio: p.bio,
    minAge: String(p.minAge),
    maxAge: String(p.maxAge),
    sameCityOnly: p.sameCityOnly,
    showInterests: p.showInterests ?? false,
    showBio: p.showBio ?? false,
    showJob: p.showJob ?? false,
    showEducation: p.showEducation ?? false,
    showGoal: p.showGoal ?? false,
    confirmed: true,
  }
}

function birthDateLimit(years: number) {
  const date = new Date()
  date.setFullYear(date.getFullYear() - years)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const selectClass =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  )
}

function Chip({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={
        'rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ' +
        (selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-foreground hover:bg-secondary')
      }
    >
      {children}
    </button>
  )
}

export function ProfileForm({
  initial,
  submitLabel,
  onSaved,
}: {
  initial?: ProfileInitial
  submitLabel: string
  onSaved?: () => void
}) {
  const { t, language } = useLanguage()
  const upsert = useMutation(api.profiles.upsertMine)
  const [form, setForm] = useState<FormState>(() => initialState(initial))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const genderLocked = !!initial

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setSaved(false)
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function toggleInterest(interest: string) {
    setSaved(false)
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }))
  }

  async function submit() {
    if (!form.gender) return setError(t('chooseGender'))
    if (!form.goal) return setError(t('chooseGoal'))
    if (!form.city) return setError(t('chooseCity'))
    if (!form.education) return setError(t('chooseEducation'))

    setError(null)
    setSaving(true)
    try {
      const result = await upsert({
        name: form.name,
        gender: form.gender,
        birthDate: form.birthDate,
        city: form.city,
        education: form.education,
        job: form.job,
        goal: form.goal,
        interests: form.interests,
        bio: form.bio,
        minAge: Number(form.minAge),
        maxAge: Number(form.maxAge),
        sameCityOnly: form.sameCityOnly,
        showInterests: form.showInterests,
        showBio: form.showBio,
        showJob: form.showJob,
        showEducation: form.showEducation,
        showGoal: form.showGoal,
        confirmed: form.confirmed,
      })
      if (!result.ok) {
        setError(result.message)
        return
      }
      setSaved(true)
      onSaved?.()
    } catch {
      setError(language === 'en' ? 'Could not save. Please try again.' : language === 'ku' ? 'پاشەکەوتکردن سەرکەوتوو نەبوو. دووبارە هەوڵ بدەرەوە.' : 'صار خطأ بالحفظ. جرّب مرة ثانية.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-extrabold">{t('aboutYou')}</h2>

      <Field label="الاسم الظاهر للأعضاء">
        <Input
          value={form.name}
          maxLength={30}
          onChange={(e) => update('name', e.target.value)}
          placeholder="اسمك أو اسم مستعار"
        />
        <p className="text-xs leading-6 text-muted-foreground">اختار الاسم اللي تحب يظهر بملفك. مو مطلوب تكتب اسمك الثلاثي أو الاسم الموجود بالهوية؛ بيانات الوثيقة تبقى خاصة بالمراجعة فقط.</p>
      </Field>

      <div className="space-y-1.5">
        <span className="text-sm font-medium">
          {t('gender')} {genderLocked && <span className="text-muted-foreground">({t('cannotChange')})</span>}
        </span>
        <div className="flex gap-2">
          {(['male', 'female'] as Gender[]).map((g) => (
            <Chip
              key={g}
              disabled={genderLocked}
              selected={form.gender === g}
              onClick={() => update('gender', g)}
            >
              {g === 'male' ? t('male') : t('female')}
            </Chip>
          ))}
        </div>
      </div>

      <Field label={language === 'en' ? 'Date of birth' : language === 'ku' ? 'بەرواری لەدایکبوون' : 'تاريخ الميلاد'}>
        <Input
          type="date"
          value={form.birthDate}
          min={birthDateLimit(71)}
          max={birthDateLimit(18)}
          onChange={(e) => update('birthDate', e.target.value)}
          required
        />
        <p className="text-xs text-muted-foreground">{language === 'en' ? 'Your exact date is private; only your age is shown.' : language === 'ku' ? 'بەرواری تەواو نهێنییە؛ تەنها تەمەنت پیشان دەدرێت.' : 'تاريخ الميلاد الكامل يبقى خاصاً؛ يظهر عمرك فقط.'}</p>
      </Field>

      <Field label={t('city')}>
        <select
          className={selectClass}
          value={form.city}
          onChange={(e) => update('city', e.target.value)}
        >
          <option value="">{t('choose')}</option>
          {IRAQ_CITIES.map((c) => (
            <option key={c} value={c}>
              {translateOption(c, language)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('education')}>
        <select
          className={selectClass}
          value={form.education}
          onChange={(e) => update('education', e.target.value)}
        >
          <option value="">{t('choose')}</option>
          {EDUCATION.map((e) => (
            <option key={e} value={e}>
              {translateOption(e, language)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('job')}>
        <Input
          value={form.job}
          maxLength={40}
          onChange={(e) => update('job', e.target.value)}
          placeholder={language === 'en' ? 'e.g. Teacher, student, business owner' : language === 'ku' ? 'بۆ نموونە: مامۆستا، خوێندکار، خاوەن کار' : 'مثال: موظف، طالب، صاحب محل'}
        />
      </Field>

      <div className="space-y-1.5">
        <span className="text-sm font-medium">{t('whatLookingFor')}</span>
        <div className="flex gap-2">
          {(['marriage', 'acquaintance'] as Goal[]).map((g) => (
            <Chip key={g} selected={form.goal === g} onClick={() => update('goal', g)}>
              {g === 'marriage' ? t('marriage') : t('acquaintance')}
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-sm font-medium">{t('interests')}</span>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Chip key={i} selected={form.interests.includes(i)} onClick={() => toggleInterest(i)}>
              {translateOption(i, language)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h3 className="font-bold">{t('privacy')}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('privacyHint')}</p>
        {([
          ['showInterests', t('interests')],
          ['showBio', t('bio')],
          ['showJob', t('job')],
          ['showEducation', t('education')],
          ['showGoal', t('goalLabel')],
        ] as const).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-3 text-sm">
            <span className="font-medium">{label}</span>
            <span className="flex items-center gap-2">
              <span className={form[key] ? 'text-emerald-600' : 'text-muted-foreground'}>{form[key] ? t('public') : t('private')}</span>
              <input type="checkbox" aria-label={`Show ${label} publicly`} className="size-5 accent-primary" checked={form[key]} onChange={(e) => update(key, e.target.checked)} />
            </span>
          </label>
        ))}
      </div>

      <Field label={t('bio')}>
        <textarea
          className="min-h-24 w-full rounded-md border border-input bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          maxLength={300}
          value={form.bio}
          onChange={(e) => update('bio', e.target.value)}
          placeholder={t('bioPlaceholder')}
        />
      </Field>

      <h2 className="pt-2 text-2xl font-extrabold">{t('desiredPartner')}</h2>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t('ageFrom')}>
          <Input
            type="number"
            inputMode="numeric"
            value={form.minAge}
            onChange={(e) => update('minAge', e.target.value)}
          />
        </Field>
        <Field label={t('ageTo')}>
          <Input
            type="number"
            inputMode="numeric"
            value={form.maxAge}
            onChange={(e) => update('maxAge', e.target.value)}
          />
        </Field>
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <input
          type="checkbox"
          className="size-5 accent-primary"
          checked={form.sameCityOnly}
          onChange={(e) => update('sameCityOnly', e.target.checked)}
        />
        <span className="text-sm font-medium">{t('sameCity')}</span>
      </label>

      <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-primary"
          checked={form.confirmed}
          onChange={(e) => update('confirmed', e.target.checked)}
        />
        <span className="text-sm leading-relaxed">
          {t('confirm')}
        </span>
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl bg-secondary p-3 text-sm font-medium text-secondary-foreground">
          {t('saved')}
        </p>
      )}

      <Button size="lg" className="w-full text-base" disabled={saving} onClick={() => void submit()}>
        {saving ? t('saving') : submitLabel}
      </Button>
    </section>
  )
}
