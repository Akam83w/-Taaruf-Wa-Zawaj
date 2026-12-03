import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@/lib/supabase-react'
import { useAuthActions } from '@/lib/supabase-auth'
import { api } from '@/lib/api-ref'
import { AuthWrapper } from '@/components/auth-wrapper'
import { ProfileForm } from '@/components/profile-form'
import { Button } from '@/components/ui/button'
import siteMetadata from '../metadata.json'

const appMeta = siteMetadata['/app']

export const Route = createFileRoute('/app')({
  head: () => ({
    meta: [
      { title: appMeta.title },
      { name: 'description', content: appMeta.description },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: AppLayout,
})

function AppLayout() {
  return (
    <AuthWrapper>
      <ProfileGate />
    </AuthWrapper>
  )
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-muted-foreground">جاري التحميل...</p>
    </div>
  )
}

function ProfileGate() {
  const user = useQuery(api.users.currentLoggedInUser)
  const profile = useQuery(api.profiles.getMine)
  const { signOut } = useAuthActions()

  if (user === undefined || profile === undefined) return <Loading />

  if (profile === null) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-xl space-y-4 px-4 py-6">
          <p className="text-xl font-extrabold text-primary">أهلاً بك في نصيب</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            كمّل ملفك الشخصي حتى نرشّح لك أشخاصاً مناسبين. التسجيل والترشيحات مجانية.
          </p>
          <ProfileForm submitLabel="احفظ وابدأ" />
          <Button variant="ghost" className="w-full" onClick={() => void signOut()}>
            تسجيل الخروج
          </Button>
        </div>
      </div>
    )
  }

  if (profile.suspended) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <p className="text-xl font-bold">حسابك موقوف</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          تم إيقاف هذا الحساب بسبب مخالفة شروط الاستخدام.
        </p>
        <Button variant="outline" onClick={() => void signOut()}>
          تسجيل الخروج
        </Button>
      </div>
    )
  }

  const isAdmin = !!user?.isAdmin

  const base =
    'flex flex-1 flex-col items-center gap-0.5 py-3 text-xs font-medium transition-colors'
  const activeProps = { className: `${base} text-primary` }
  const inactiveProps = { className: `${base} text-muted-foreground` }

  return (
    <div className="min-h-screen bg-background pb-20 text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <span className="text-xl font-extrabold text-primary">نصيب</span>
          <span className="text-sm text-muted-foreground">أهلاً {profile.name}</span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-5">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 border-t border-border bg-card">
        <div className="mx-auto flex max-w-xl">
          <Link
            to="/app"
            activeOptions={{ exact: true }}
            activeProps={activeProps}
            inactiveProps={inactiveProps}
          >
            ترشيحات
          </Link>
          <Link to="/app/likes" activeProps={activeProps} inactiveProps={inactiveProps}>
            الإعجابات
          </Link>
          <Link to="/app/chats" activeProps={activeProps} inactiveProps={inactiveProps}>
            محادثات
          </Link>
          <Link to="/app/subscribe" activeProps={activeProps} inactiveProps={inactiveProps}>
            الاشتراك
          </Link>
          <Link to="/app/profile" activeProps={activeProps} inactiveProps={inactiveProps}>
            حسابي
          </Link>
          {isAdmin && (
            <Link to="/app/admin" activeProps={activeProps} inactiveProps={inactiveProps}>
              الإدارة
            </Link>
          )}
        </div>
      </nav>
    </div>
  )
}
