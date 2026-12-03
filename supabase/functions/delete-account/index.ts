import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': 'https://naseeb-marriage.netlify.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405, headers: { ...cors, 'Content-Type': 'application/json' } })
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) throw new Error('authentication_required')
    const token = authHeader.slice(7)
    const url = Deno.env.get('SUPABASE_URL')!
    const publishableKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}')
    const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
    const anonKey = publishableKeys.default || Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = secretKeys.default
    if (!serviceKey) throw new Error('server_configuration_missing')

    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: authData, error: authError } = await authClient.auth.getUser(token)
    if (authError || !authData.user) throw new Error('invalid_session')
    const userId = authData.user.id

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    for (const bucket of ['profile-photos', 'payment-receipts', 'verification-documents']) {
      let offset = 0
      while (true) {
        const { data: objects, error } = await admin.storage.from(bucket).list(userId, { limit: 100, offset })
        if (error) throw error
        if (!objects?.length) break
        const paths = objects.filter((o) => o.id || o.metadata).map((o) => `${userId}/${o.name}`)
        if (paths.length) {
          const { error: removeError } = await admin.storage.from(bucket).remove(paths)
          if (removeError) throw removeError
        }
        if (objects.length < 100) break
        offset += 100
      }
    }
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
    if (deleteError) throw deleteError
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'account_deletion_failed'
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
})
