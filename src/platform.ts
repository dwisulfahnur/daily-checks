/** True when running inside the Tauri desktop app (macOS build) rather than a browser. */
export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * Subscribe to an event sent by the desktop app (e.g. from the menu bar menu).
 * Does nothing in the browser. Returns an unsubscribe function.
 */
export function onDesktopEvent<T = unknown>(name: string, handler: (payload: T) => void): () => void {
  if (!isDesktop) return () => {}
  let unlisten: (() => void) | undefined
  let cancelled = false
  void import('@tauri-apps/api/event')
    .then(({ listen }) => listen<T>(name, (event) => handler(event.payload)))
    .then((fn) => {
      if (cancelled) fn()
      else unlisten = fn
    })
  return () => {
    cancelled = true
    unlisten?.()
  }
}

/** Call a command in the desktop app. Does nothing in the browser. */
export async function invokeDesktop(command: string, args?: Record<string, unknown>): Promise<void> {
  if (!isDesktop) return
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke(command, args)
}
