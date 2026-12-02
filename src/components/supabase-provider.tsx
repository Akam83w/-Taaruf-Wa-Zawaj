import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

type AuthState = { ready: boolean; session: Session | null; user: User | null }
const AuthContext = createContext<AuthState>({ ready: false, session: null, user: null })

export function useAuthSession() {
  return useContext(AuthContext)
}

export default function AppSupabaseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ ready: false, session: null, user: null })

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setState({ ready: true, session: data.session, user: data.session?.user ?? null })
    }).catch(() => {
      if (active) setState({ ready: true, session: null, user: null })
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ ready: true, session, user: session?.user ?? null })
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(() => state, [state])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
