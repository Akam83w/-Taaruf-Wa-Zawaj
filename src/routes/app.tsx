import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@/lib/supabase-react'
import { useAuthActions } from '@/lib/supabase-auth'
import { api } from '@/lib/api-ref'
import { AuthWrapper } from '@/components/auth-wrapper'
import { ProfileForm } from '@/components/profile-form'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/i18n'
import siteMetadata from '../metadata.json'
import { LanguageSwitcher } from '@/components/language-switcher'

const appMeta = siteMetadata['/app']
export const Route = createFileRoute('/app')({
  head: () => ({ meta: [{ title: appMeta.title }, { name: 'description', content: appMeta.description }, { name: 'robots', content: 'noindex' }] }),
  component: AppLayout,
})
function AppLayout() { return <AuthWrapper><ProfileGate /></AuthWrapper> }
function Loading() {
  const { t } = useLanguage()
  return <div className="flex min-h-screen items-center justify-center bg-background"><p className="text-muted-foreground">{t('loading')}</p></div>
}
function ProfileGate() {
  const user = useQuery(api.users.currentLoggedInUser)
  const profile = useQuery(api.profiles.getMine)
  const { signOut } = useAuthActions()
  const { t } = useLanguage()
  if (user === undefined || profile === undefined) return <Loading />
  if (profile === null) return (
    <div className="min-h-screen bg-background text-foreground"><div className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <p className="text-xl font-extrabold text-primary">{t('welcome')}</p><p className="text-sm leading-relaxed text-muted-foreground">{t('completeProfile')}</p>
      <ProfileForm submitLabel={t('saveStart')} /><Button variant="ghost" className="w-full" onClick={() => void signOut()}>{t('logout')}</Button>
    </div></div>
  )
  if (profile.suspended) return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center"><p className="text-xl font-bold">{t('suspended')}</p><p className="text-sm leading-relaxed text-muted-foreground">{t('suspendedText')}</p><Button variant="outline" onClick={() => void signOut()}>{t('logout')}</Button></div>
  const isAdmin = !!user?.isAdmin
  const base = 'flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors'
  const activeProps = { className: `${base} text-primary` }
  const inactiveProps = { className: `${base} text-muted-foreground` }
  return <div className="min-h-screen bg-background pb-20 text-foreground">
    <header className="border-b border-border bg-card"><div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3"><span className="text-xl font-extrabold text-primary">نصيب</span><div className="flex items-center gap-2"><LanguageSwitcher compact /><span className="text-sm text-muted-foreground">{t('hello')} {profile.name}</span></div></div></header>
    <main className="mx-auto max-w-xl px-4 py-5"><Outlet /></main>
    <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-card"><div className="mx-auto flex max-w-xl">
      <Link to="/app" activeOptions={{ exact: true }} activeProps={activeProps} inactiveProps={inactiveProps}>{t('recommendations')}</Link>
      <Link to="/app/likes" activeProps={activeProps} inactiveProps={inactiveProps}>{t('likes')}</Link>
      <Link to="/app/chats" activeProps={activeProps} inactiveProps={inactiveProps}>{t('chats')}</Link>
      <Link to="/app/blocked" activeProps={activeProps} inactiveProps={inactiveProps}>{t('blockedUsers')}</Link>
      <Link to="/app/subscribe" activeProps={activeProps} inactiveProps={inactiveProps}>{t('subscription')}</Link>
      <Link to="/app/profile" activeProps={activeProps} inactiveProps={inactiveProps}>{t('myAccount')}</Link>
      {isAdmin && <Link to="/app/admin" activeProps={activeProps} inactiveProps={inactiveProps}>{t('admin')}</Link>}
    </div></nav>
  </div>
}