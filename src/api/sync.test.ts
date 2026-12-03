import { beforeEach, describe, expect, it, vi } from 'vitest'

// A fake Supabase that records upserts; `onUpsert` lets a test act in the middle of an upload.
const sent: { table: string; rows: unknown[] }[] = []
let onUpsert: (table: string) => void = () => {}
vi.mock('./supabaseClient', () => ({
  supabase: {
    from: (table: string) => ({
      select: async () => ({ data: [{ id: 'remote-home', name: 'Home' }], error: null }),
      upsert: async (rows: unknown[]) => {
        sent.push({ table, rows })
        onUpsert(table)
        return { error: null }
      },
    }),
  },
}))

const local = await import('./localStore')
const { uploadLocalData } = await import('./sync')

class MemoryStorage {
  private items = new Map<string, string>()
  getItem = (k: string) => this.items.get(k) ?? null
  setItem = (k: string, v: string) => void this.items.set(k, v)
  removeItem = (k: string) => void this.items.delete(k)
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  sent.length = 0
  onUpsert = () => {}
})

const routine = {
  title: 'Stretch',
  notes: null,
  category_id: null,
  priority: 'medium' as const,
  due_time: null,
  recurrence: 'daily' as const,
  days_of_week: [],
  date: null,
  start_date: '2026-12-01',
}

describe('uploadLocalData', () => {
  it('does nothing for untouched starter data', async () => {
    await uploadLocalData()
    expect(sent).toEqual([])
  })

  it('uploads, then clears the device copy', async () => {
    local.createTask(routine)
    await uploadLocalData()
    expect(sent.find((s) => s.table === 'tasks')?.rows).toHaveLength(1)
    expect(local.hasLocalChanges()).toBe(false)
  })

  it('sends again what was written during the upload instead of losing it', async () => {
    const task = local.createTask(routine)
    let checked = false
    onUpsert = (table) => {
      if (table === 'tasks' && !checked) {
        checked = true
        local.addCompletion(task.id, '2026-12-03') // e.g. checked from the menu bar mid-upload
      }
    }
    await uploadLocalData()
    const completions = sent.filter((s) => s.table === 'task_completions').flatMap((s) => s.rows)
    expect(completions).toContainEqual(expect.objectContaining({ task_id: task.id, date: '2026-12-03' }))
    expect(local.hasLocalChanges()).toBe(false)
  })
})
