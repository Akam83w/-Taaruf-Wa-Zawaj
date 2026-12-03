import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import '../styles.css'
import AppSupabaseProvider from '@/components/supabase-provider'
import { LanguageProvider } from '@/lib/i18n'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'manifest', href: '/manifest.json' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head><HeadContent /></head>
      <body>
        <LanguageProvider>
          <AppSupabaseProvider>{children}</AppSupabaseProvider>
        </LanguageProvider>
        <Scripts />
      </body>
    </html>
  )
}