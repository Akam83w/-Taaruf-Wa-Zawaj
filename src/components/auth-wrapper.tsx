import { useAuthSession } from '@/components/supabase-provider'
import { SignInForm } from '@/components/sign-in-form'

export function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { ready, session } = useAuthSession()
  if (!ready) return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-muted-foreground">جاري التحميل...</p>
    </div>
  )
  return session ? <>{children}</> : <SignInForm />
}
