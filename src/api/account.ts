import { supabase } from './supabaseClient'

/** Emails the signed-in user a 6-digit code (Supabase "Reauthentication" template). */
export async function sendDeleteCode(): Promise<void> {
  const { error } = await supabase.auth.reauthenticate()
  if (error) throw error
}

/**
 * Permanently deletes the signed-in user and all their data, if `code` is the
 * one from sendDeleteCode() (see migration 0004). Returns false for a wrong or
 * expired code; the code is then used up and a new one must be sent.
 */
export async function deleteAccount(code: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('delete_account', { code })
  if (error) throw error
  return data === true
}
