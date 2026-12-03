import type { Category, Completion, DateKey, Task } from '../core'

/**
 * Data for people who aren't signed in, kept in this device's localStorage.
 * Each function mirrors its Supabase counterpart in categories.ts / tasks.ts / completions.ts,
 * including the database's check constraints, so whatever is saved here can be uploaded later.
 */

const KEY = 'dc.local.v1'
const STARTED_KEY = 'dc.started'
export const LOCAL_USER_ID = 'local'

export interface LocalData {
  categories: Category[]
  tasks: Task[]
  completions: Completion[]
  /** True once the person has changed anything; untouched starter data is never uploaded. */
  dirty: boolean
  /** Bumped on every write, so an upload can tell whether anything changed while it ran. */
  rev?: number
}

/** Same starter categories the database gives a new account (see `handle_new_user`). */
export const STARTER_CATEGORIES: Pick<Category, 'name' | 'color' | 'icon'>[] = [
  { name: 'Home', color: '#10b981', icon: '🏠' },
  { name: 'Office', color: '#3b82f6', icon: '💼' },
  { name: 'Personal Project', color: '#f59e0b', icon: '🚀' },
]

const storage = (): Storage | undefined => globalThis.localStorage

function fresh(): LocalData {
  const now = new Date().toISOString()
  return {
    categories: STARTER_CATEGORIES.map((c, i) => ({
      ...c,
      id: crypto.randomUUID(),
      user_id: LOCAL_USER_ID,
      sort_order: i,
      archived_at: null,
      created_at: now,
    })),
    tasks: [],
    completions: [],
    dirty: false,
  }
}

/** Reads straight from storage every time, so several tabs never work from a stale copy. */
export function readLocal(): LocalData {
  const raw = storage()?.getItem(KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as LocalData
    } catch {
      // Corrupt data: fall through to a fresh store rather than breaking the app.
    }
  }
  const data = fresh()
  storage()?.setItem(KEY, JSON.stringify(data))
  return data
}

function write(update: (data: LocalData) => void) {
  const data = readLocal()
  update(data)
  data.dirty = true
  data.rev = (data.rev ?? 0) + 1
  storage()?.setItem(KEY, JSON.stringify(data))
  markStarted()
  // Ask the browser not to evict this data under storage pressure. Best effort.
  void globalThis.navigator?.storage?.persist?.().catch(() => {})
}

/** True when there is something on this device worth uploading to an account. */
export const hasLocalChanges = () => readLocal().dirty

/** Forget this device's data (after it was uploaded, or when the person discards it). */
export function resetLocal() {
  storage()?.removeItem(KEY)
}

/** The person chose to use the app (with or without an account), so the web skips the landing page. */
export const hasStarted = () => storage()?.getItem(STARTED_KEY) === '1' || hasLocalChanges()
export function markStarted() {
  storage()?.setItem(STARTED_KEY, '1')
}

// ── Validation: the same rules as the database's check constraints ──────────

function check(ok: boolean, message: string) {
  if (!ok) throw new Error(message)
}

function validateCategory(c: Category) {
  check(c.name.length >= 1 && c.name.length <= 60, 'Category name must be 1–60 characters')
  check(/^#[0-9a-fA-F]{6}$/.test(c.color), 'Category color must look like #rrggbb')
  check(c.icon.length >= 1 && c.icon.length <= 16, 'Category icon must be 1–16 characters')
}

function validateTask(t: Task, categories: Category[]) {
  check(t.title.length >= 1 && t.title.length <= 200, 'Title must be 1–200 characters')
  check(t.notes === null || t.notes.length <= 2000, 'Notes must be at most 2000 characters')
  check(t.recurrence !== 'once' || t.date !== null, 'A one-off task needs a date')
  check(t.recurrence !== 'weekly' || t.days_of_week.length > 0, 'A weekly routine needs at least one day')
  check(t.days_of_week.every((d) => Number.isInteger(d) && d >= 0 && d <= 6), 'Invalid day of week')
  check(t.category_id === null || categories.some((c) => c.id === t.category_id), 'Unknown category')
}

// ── Categories ───────────────────────────────────────────────────────────────

const bySortThenCreated = <T extends { sort_order: number; created_at: string }>(a: T, b: T) =>
  a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)

export function listCategories(): Category[] {
  return [...readLocal().categories].sort(bySortThenCreated)
}

export function createCategory(input: Partial<Category> & Pick<Category, 'name' | 'color' | 'icon'>): Category {
  const category: Category = {
    sort_order: 0,
    archived_at: null,
    ...input,
    id: crypto.randomUUID(),
    user_id: LOCAL_USER_ID,
    created_at: new Date().toISOString(),
  }
  validateCategory(category)
  write((d) => d.categories.push(category))
  return category
}

export function updateCategory(id: string, patch: Partial<Category>): Category {
  let updated: Category | undefined
  write((d) => {
    const i = d.categories.findIndex((c) => c.id === id)
    check(i >= 0, 'Category not found')
    updated = { ...d.categories[i], ...patch, id, user_id: LOCAL_USER_ID }
    validateCategory(updated)
    d.categories[i] = updated
  })
  return updated!
}

// ── Tasks ────────────────────────────────────────────────────────────────────

export function listTasks(): Task[] {
  return [...readLocal().tasks].sort(bySortThenCreated)
}

export function createTask(input: Partial<Task> & Omit<Task, 'id' | 'user_id' | 'archived_at' | 'sort_order' | 'created_at'>): Task {
  let task: Task | undefined
  write((d) => {
    task = {
      archived_at: null,
      sort_order: 0,
      ...input,
      id: crypto.randomUUID(),
      user_id: LOCAL_USER_ID,
      created_at: new Date().toISOString(),
    }
    validateTask(task, d.categories)
    d.tasks.push(task)
  })
  return task!
}

export function updateTask(id: string, patch: Partial<Task>): Task {
  let updated: Task | undefined
  write((d) => {
    const i = d.tasks.findIndex((t) => t.id === id)
    check(i >= 0, 'Task not found')
    updated = { ...d.tasks[i], ...patch, id, user_id: LOCAL_USER_ID }
    validateTask(updated, d.categories)
    d.tasks[i] = updated
  })
  return updated!
}

/** Like the database's `on delete cascade`: the task's completions go with it. */
export function deleteTask(id: string) {
  write((d) => {
    d.tasks = d.tasks.filter((t) => t.id !== id)
    d.completions = d.completions.filter((c) => c.task_id !== id)
  })
}

// ── Completions ──────────────────────────────────────────────────────────────

export function listCompletionsSince(from: DateKey): Completion[] {
  return readLocal()
    .completions.filter((c) => c.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

/** Like the upsert on `(task_id, date)`: checking twice keeps one row. */
export function addCompletion(taskId: string, date: DateKey): Completion {
  let row: Completion | undefined
  write((d) => {
    check(d.tasks.some((t) => t.id === taskId), 'Task not found')
    row = d.completions.find((c) => c.task_id === taskId && c.date === date)
    if (!row) {
      row = { id: crypto.randomUUID(), user_id: LOCAL_USER_ID, task_id: taskId, date, completed_at: new Date().toISOString() }
      d.completions.push(row)
    }
  })
  return row!
}

export function removeCompletion(taskId: string, date: DateKey) {
  write((d) => {
    d.completions = d.completions.filter((c) => !(c.task_id === taskId && c.date === date))
  })
}
