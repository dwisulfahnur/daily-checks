import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { completionKey, shortTime, sortTasks, tasksForDate, todayKey } from '../core'
import { qk, useCompletions, useTasks, useTimezone, useToggleCompletion } from '../hooks/data'
import { invokeDesktop, onDesktopEvent } from '../platform'

/** How often to pull changes made on other devices while the window may be hidden. */
const REFRESH_MS = 2 * 60_000

/**
 * Desktop only: keeps the menu bar "Today's Tasks" submenu in sync with today's
 * tasks, and checks tasks off when they're clicked there. Renders nothing.
 */
export default function DesktopTraySync() {
  const tz = useTimezone()
  const qc = useQueryClient()
  const { data: tasks = [], isSuccess: tasksReady } = useTasks()
  const { done, isSuccess: doneReady } = useCompletions()
  const { mutate: toggle } = useToggleCompletion()

  // Re-render every minute so the list rolls over at midnight.
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000)
    return () => clearInterval(id)
  }, [])
  const today = todayKey(tz)

  // The window is often hidden, so refetch on a timer instead of only on focus.
  useEffect(() => {
    const id = setInterval(() => {
      void qc.invalidateQueries({ queryKey: qk.tasks })
      void qc.invalidateQueries({ queryKey: qk.completions })
    }, REFRESH_MS)
    return () => clearInterval(id)
  }, [qc])

  const todays = useMemo(() => sortTasks(tasksForDate(tasks, today, tz), () => false), [tasks, today, tz])
  // Serialized so the effect below only runs when the menu would actually change.
  const menuItems = useMemo(
    () =>
      JSON.stringify(
        todays.map((t) => ({
          id: t.id,
          title: t.due_time ? `${t.title}  ·  ${shortTime(t.due_time)}` : t.title,
          done: done.has(completionKey(t.id, today)),
        })),
      ),
    [todays, done, today],
  )

  useEffect(() => {
    if (!tasksReady || !doneReady) return
    invokeDesktop('set_tray_tasks', { tasks: JSON.parse(menuItems) }).catch(console.error)
  }, [menuItems, tasksReady, doneReady])

  // Clicking a task in the menu bar toggles it for today.
  const latest = useRef({ todays, done, today })
  useEffect(() => {
    latest.current = { todays, done, today }
  })
  useEffect(
    () =>
      onDesktopEvent<string>('toggle-task', (id) => {
        const { todays, done, today } = latest.current
        const task = todays.find((t) => t.id === id)
        if (task) toggle({ task, date: today, done: !done.has(completionKey(id, today)) })
      }),
    [toggle],
  )

  return null
}
