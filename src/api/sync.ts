import type { Category, Task } from '../core'
import { hasLocalChanges, readLocal, resetLocal, type LocalData } from './localStore'
import { supabase } from './supabaseClient'

type CategoryRow = Omit<Category, 'user_id'>
type TaskRow = Omit<Task, 'user_id'>
type CompletionRow = { task_id: string; date: string; completed_at: string }

export interface UploadPlan {
  categories: CategoryRow[]
  tasks: TaskRow[]
  completions: CompletionRow[]
}

const nameKey = (name: string) => name.trim().toLocaleLowerCase()

function withoutUser<T extends { user_id: string }>(row: T): Omit<T, 'user_id'> {
  const copy: Partial<T> = { ...row }
  delete copy.user_id
  return copy as Omit<T, 'user_id'>
}

/**
 * Decides what to send when this device's data joins an account.
 * - A local category with the same name as one in the account (e.g. the starter "Home") merges
 *   into it; its tasks move to the account's category. Other categories are added.
 * - Tasks and completions are added. `user_id` is left out so the database fills in `auth.uid()`.
 * Local ids are UUIDs, so they're kept: running the upload twice can't create duplicates.
 */
export function planUpload(local: Pick<LocalData, 'categories' | 'tasks' | 'completions'>, remoteCategories: Pick<Category, 'id' | 'name'>[]): UploadPlan {
  const remoteByName = new Map<string, string>()
  for (const c of remoteCategories) if (!remoteByName.has(nameKey(c.name))) remoteByName.set(nameKey(c.name), c.id)

  const categoryId = new Map<string, string>()
  const categories: CategoryRow[] = []
  for (const c of local.categories.map(withoutUser)) {
    const existing = remoteByName.get(nameKey(c.name))
    if (existing) categoryId.set(c.id, existing)
    else {
      categoryId.set(c.id, c.id)
      categories.push(c)
    }
  }

  const tasks: TaskRow[] = local.tasks.map(withoutUser).map((t) => ({
    ...t,
    category_id: t.category_id ? (categoryId.get(t.category_id) ?? null) : null,
  }))

  const taskIds = new Set(local.tasks.map((t) => t.id))
  const completions = local.completions
    .filter((c) => taskIds.has(c.task_id))
    .map(({ task_id, date, completed_at }) => ({ task_id, date, completed_at }))

  return { categories, tasks, completions }
}

const CHUNK = 500

async function inChunks<T>(rows: T[], send: (chunk: T[]) => PromiseLike<{ error: unknown }>) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await send(rows.slice(i, i + CHUNK))
    if (error) throw error
  }
}

async function uploadOnce(local: LocalData) {
  const { data: remote, error } = await supabase.from('categories').select('id, name')
  if (error) throw error
  const plan = planUpload(local, remote)

  // Order matters: row-level security only accepts tasks whose category, and completions whose
  // task, already belong to the user. Categories and tasks overwrite on id, so a later pass sends
  // edits made during an earlier one; those ids are local UUIDs, so only rows this upload made change.
  await inChunks(plan.categories, (rows) => supabase.from('categories').upsert(rows, { onConflict: 'id' }))
  await inChunks(plan.tasks, (rows) => supabase.from('tasks').upsert(rows, { onConflict: 'id' }))
  await inChunks(plan.completions, (rows) =>
    supabase.from('task_completions').upsert(rows, { onConflict: 'task_id,date', ignoreDuplicates: true }),
  )
}

async function upload() {
  for (;;) {
    // Re-checked each pass: another tab may have finished the upload while this one waited for the lock.
    if (!hasLocalChanges()) return
    const local = readLocal()
    await uploadOnce(local)
    // The app keeps writing to this device during the upload (e.g. a check from the menu bar).
    // Forget the device copy only if nothing changed since the snapshot; otherwise send it again.
    if ((readLocal().rev ?? 0) === (local.rev ?? 0)) {
      resetLocal()
      return
    }
  }
}

/**
 * Uploads this device's data to the signed-in account, then clears it locally.
 * Safe to call again after a failure. A browser lock stops two open tabs from uploading at once.
 */
export async function uploadLocalData(): Promise<void> {
  const locks = globalThis.navigator?.locks
  if (locks) await locks.request('dc-upload-local-data', upload)
  else await upload()
}
