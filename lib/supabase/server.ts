import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  const authToken = cookieStore.get('sb-rjdsmgpsncjxglkeeust-auth-token')?.value

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  if (authToken) {
    try {
      const session = JSON.parse(decodeURIComponent(authToken))
      if (session.access_token && session.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        })
      }
    } catch (error) {
      // Cookie format error, ignore
    }
  }

  return supabase
}
