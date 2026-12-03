import type { Profile } from '../core'
import { isCloud } from './backend'
import { LOCAL_USER_ID } from './localStore'
import { supabase } from './supabaseClient'

const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

/** Signed out, the day always follows this device's timezone. */
export async function getProfile(): Promise<Profile | null> {
  if (!isCloud()) return { id: LOCAL_USER_ID, timezone: deviceTz() }
  const { data, error } = await supabase.from('profiles').select('id, timezone').maybeSingle()
  if (error) throw error
  return data
}

export async function updateTimezone(id: string, timezone: string): Promise<void> {
  if (!isCloud()) return
  const { error } = await supabase.from('profiles').update({ timezone }).eq('id', id)
  if (error) throw error
}
