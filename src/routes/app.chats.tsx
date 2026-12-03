import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@/lib/supabase-react'
import { api } from '@/lib/api-ref'
import { useLanguage } from '@/lib/i18n'

export const Route = createFileRoute('/app/chats')({
  component: Chats,
})

function Chats() {
  const { t } = useLanguage()
  const result = useQuery(api.chat.listMine)

  if (result === undefined) {
    return <p className="text-center text-muted-foreground">{t('loading')}</p>
  }
  if (!result.ok) {
    return <p className="rounded-xl bg-secondary p-4 text-sm">{result.message}</p>
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('yourChats')}</h1>

      {result.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-5 text-center text-sm leading-relaxed text-muted-foreground">
          {t('noChats')}
        </div>
      ) : (
        <ul className="space-y-2">
          {result.items.map((c) => (
            <li key={c.conversationId}>
              <Link
                to="/app/chat/$conversationId"
                params={{ conversationId: c.conversationId }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary font-extrabold text-secondary-foreground">
                  {c.otherName.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{c.otherName}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {c.locked
                      ? '{t('lockedChat')}'
                      : c.lastMessagePreview || '{t('startGreeting')}'}
                  </p>
                </div>
                {c.locked && (
                  <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    {t('locked')}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
