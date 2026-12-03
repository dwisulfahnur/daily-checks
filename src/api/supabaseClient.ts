import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'missing-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // PKCE: an emailed sign-in link carries a one-time code that only the browser or app that asked
    // for it can use (it holds the matching secret), so another app opening the link gets nothing.
    flowType: 'pkce',
    // The link's code is exchanged explicitly by the /auth/callback page (see authLinks.ts), the same
    // way in the browser and in the native apps, where the link arrives as a deep link instead.
    detectSessionInUrl: false,
  },
})
