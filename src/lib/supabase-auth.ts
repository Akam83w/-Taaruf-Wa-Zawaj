import { supabase } from '@/lib/supabase'

function normalizeEmail(value: FormDataEntryValue | null) {
  return String(value ?? '').trim().toLowerCase()
}

export function useAuthActions() {
  return {
    signOut: async () => {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    },

    signUp: async (formData: FormData, captchaToken?: string) => {
      const email = normalizeEmail(formData.get('email'))
      const password = String(formData.get('password') ?? '')
      if (!email) throw new Error('EMAIL_REQUIRED')
      if (password.length < 8) throw new Error('PASSWORD_TOO_SHORT')
      if (formData.get('termsAccepted') !== 'true') throw new Error('TERMS_REQUIRED')

      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { captchaToken, data: { terms_accepted_at: new Date().toISOString() } },
      })
      if (error) {
        if (error.message.toLowerCase().includes('already registered') ||
            error.message.toLowerCase().includes('already been registered') ||
            error.message.toLowerCase().includes('user already exists')) {
          throw new Error('EMAIL_ALREADY_REGISTERED')
        }
        throw error
      }

      // Supabase may return a user without a session when email confirmation is still enabled.
      // Do not pretend registration completed: the dashboard setting must be turned off for this test flow.
      if (!data.session) {
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          throw new Error('EMAIL_ALREADY_REGISTERED')
        }
        return { requiresEmailConfirmation: true }
      }
      return { requiresEmailConfirmation: false }
    },

    signIn: async (formData: FormData, captchaToken?: string) => {
      const email = normalizeEmail(formData.get('email'))
      const password = String(formData.get('password') ?? '')
      if (!email) throw new Error('EMAIL_REQUIRED')
      if (!password) throw new Error('PASSWORD_REQUIRED')

      const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })
      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          throw new Error('INVALID_CREDENTIALS')
        }
        throw error
      }
    },
  }
}
