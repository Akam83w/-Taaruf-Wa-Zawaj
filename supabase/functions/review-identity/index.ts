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
    const url = Deno.env.get('SUPABASE_URL')!
    const publishableKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}')
    const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
    const anonKey = publishableKeys.default || Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = secretKeys.default
    if (!serviceKey) throw new Error('server_configuration_missing')
    const token = authHeader.slice(7)
    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: authData, error: authError } = await authClient.auth.getUser(token)
    if (authError || !authData.user) throw new Error('invalid_session')
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: actor, error: actorError } = await admin.from('users').select('role,status').eq('id', authData.user.id).single()
    if (actorError || actor?.role !== 'admin' || actor.status !== 'active') throw new Error('admin_required')
    const body = await req.json()
    if (!body?.verificationId || !['approved','rejected'].includes(body.status)) throw new Error('invalid_review_request')
    const { data: item, error: reviewError } = await admin.from('identity_verifications')
      .update({ status: body.status, admin_note: String(body.note || '').slice(0, 500), reviewed_by: authData.user.id, reviewed_at: new Date().toISOString() })
      .eq('id', body.verificationId).eq('status', 'pending').select('user_id').single()
    if (reviewError) throw reviewError
    const { error: profileError } = await admin.from('profiles')
      .update({ is_verified: body.status === 'approved' }).eq('user_id', item.user_id)
    if (profileError) throw profileError
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'identity_review_failed'
    return new Response(JSON.stringify({ error: message }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } })
  }
})
