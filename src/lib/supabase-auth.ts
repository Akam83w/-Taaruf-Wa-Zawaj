import { supabase } from '@/lib/supabase'

export function useAuthActions() {
  return {
    signOut: async () => {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    },
    signIn: async (_provider: string, formData: FormData) => {
      const email = String(formData.get('email') ?? '').trim().toLowerCase()
      const code = String(formData.get('code') ?? '').trim()
      if (!email) throw new Error('EMAIL_REQUIRED')
      if (code) {
        const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: true },
        })
        if (error) throw error
      }
    },
  }
}
