/**
 * Which store the api functions talk to.
 *
 * - **local** (default): nobody is signed in, or a sign-in is still uploading this device's data.
 *   Everything lives in this device's localStorage (`localStore.ts`).
 * - **cloud**: signed in and nothing left to upload. Everything goes to Supabase.
 *
 * Only `AuthProvider` switches it, and it clears the query cache whenever it does.
 */
let cloudUserId: string | null = null

export const isCloud = () => cloudUserId !== null

export function setCloudUser(userId: string | null) {
  cloudUserId = userId
}
