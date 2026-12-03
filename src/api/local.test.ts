import { beforeEach, describe, expect, it } from 'vitest'
import * as local from './localStore'
import { planUpload } from './sync'

// Minimal in-memory localStorage for the Node test environment.
class MemoryStorage {
  private items = new Map<string, string>()
  getItem = (k: string) => this.items.get(k) ?? null
  setItem = (k: string, v: string) => void this.items.set(k, v)
  removeItem = (k: string) => void this.items.delete(k)
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
})

const routine = (category_id: string | null, title = 'Water plants') => ({
  title,
  notes: null,
  category_id,
  priority: 'medium' as const,
  due_time: null,
  recurrence: 'daily' as const,
  days_of_week: [],
  date: null,
  start_date: '2026-12-01',
})

describe('localStore', () => {
  it('starts with the starter categories and nothing to upload', () => {
    expect(local.listCategories().map((c) => c.name)).toEqual(['Home', 'Office', 'Personal Project'])
    expect(local.hasLocalChanges()).toBe(false)
    expect(local.hasStarted()).toBe(false)
  })

  it('marks the store as changed on the first write', () => {
    local.createTask(routine(null))
    expect(local.hasLocalChanges()).toBe(true)
    expect(local.hasStarted()).toBe(true)
  })

  it('enforces the database check constraints', () => {
    expect(() => local.createTask(routine(null, ''))).toThrow(/Title/)
    expect(() => local.createTask({ ...routine(null), recurrence: 'once' })).toThrow(/date/)
    expect(() => local.createTask({ ...routine(null), recurrence: 'weekly', days_of_week: [] })).toThrow(/day/)
    expect(() => local.createTask(routine('not-a-category'))).toThrow(/category/)
    expect(() => local.createCategory({ name: 'X', color: 'red', icon: '•' })).toThrow(/color/)
    expect(local.hasLocalChanges()).toBe(false)
  })

  it('keeps one completion per task and day, and lists them from a date on', () => {
    const t = local.createTask(routine(null))
    local.addCompletion(t.id, '2026-12-01')
    local.addCompletion(t.id, '2026-12-01')
    local.addCompletion(t.id, '2026-12-03')
    expect(local.listCompletionsSince('2026-12-02').map((c) => c.date)).toEqual(['2026-12-03'])
    expect(local.listCompletionsSince('2026-01-01')).toHaveLength(2)
    local.removeCompletion(t.id, '2026-12-03')
    expect(local.listCompletionsSince('2026-01-01')).toHaveLength(1)
  })

  it('deletes a task together with its completions', () => {
    const t = local.createTask(routine(null))
    local.addCompletion(t.id, '2026-12-01')
    local.deleteTask(t.id)
    expect(local.listTasks()).toEqual([])
    expect(local.listCompletionsSince('2026-01-01')).toEqual([])
  })

  it('orders by sort_order, then creation', () => {
    const [home, office] = local.listCategories()
    local.updateCategory(home.id, { sort_order: 5 })
    expect(local.listCategories()[0].id).toBe(office.id)
  })
})

describe('planUpload', () => {
  it('merges categories by name, adds the rest, and remaps tasks', () => {
    const [home] = local.listCategories()
    const gym = local.createCategory({ name: 'Gym', color: '#ff0000', icon: '🏋️' })
    const a = local.createTask(routine(home.id, 'Dishes'))
    const b = local.createTask(routine(gym.id, 'Squats'))
    local.addCompletion(a.id, '2026-12-01')

    const plan = planUpload(local.readLocal(), [
      { id: 'remote-home', name: ' home ' },
      { id: 'remote-office', name: 'Office' },
    ])

    expect(plan.categories.map((c) => c.name)).toEqual(['Personal Project', 'Gym'])
    expect(plan.tasks.find((t) => t.id === a.id)?.category_id).toBe('remote-home')
    expect(plan.tasks.find((t) => t.id === b.id)?.category_id).toBe(gym.id)
    expect(plan.completions).toEqual([{ task_id: a.id, date: '2026-12-01', completed_at: expect.any(String) }])
    // The database fills user_id from the signed-in user.
    for (const row of [...plan.categories, ...plan.tasks]) expect(row).not.toHaveProperty('user_id')
  })
})
