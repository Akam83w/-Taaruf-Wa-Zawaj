import { useLanguage, type AppLanguage } from '@/lib/i18n'

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useLanguage()
  return (
    <label className={compact ? 'inline-flex items-center gap-2' : 'flex items-center gap-2'}>
      {!compact && <span className="text-sm font-medium">{t('language')}</span>}
      <select
        aria-label={t('language')}
        value={language}
        onChange={(event) => setLanguage(event.target.value as AppLanguage)}
        className="h-9 rounded-lg border border-border bg-background px-2 text-xs font-semibold"
      >
        <option value="ar">{t('arabic')}</option>
        <option value="ku">{t('kurdish')}</option>
        <option value="en">{t('english')}</option>
      </select>
    </label>
  )
}
