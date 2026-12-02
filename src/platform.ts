/** True when running inside the Tauri desktop app (macOS build) rather than a browser. */
export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * Subscribe to an event sent by the desktop app (e.g. from the menu bar menu).
 * Does nothing in the browser. Returns an unsubscribe function.
 */
export function onDesktopEvent(name: string, handler: () => void): () => void {
  if (!isDesktop) return () => {}
  let unlisten: (() => void) | undefined
  let cancelled = false
  void import('@tauri-apps/api/event')
    .then(({ listen }) => listen(name, handler))
    .then((fn) => {
      if (cancelled) fn()
      else unlisten = fn
    })
  return () => {
    cancelled = true
    unlisten?.()
  }
}
