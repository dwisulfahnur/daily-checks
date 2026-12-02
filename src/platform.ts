/** True inside any Tauri app (macOS, iOS) rather than a browser: no landing page, sign-in by code. */
export const isNativeApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * True inside the Tauri iOS / Android app. iPads report a Mac user agent; touch support gives
 * them away (only checked on "Macintosh", so Windows touchscreen laptops still count as desktop).
 */
export const isMobileApp =
  isNativeApp &&
  (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))

/** True inside the Tauri desktop app, which has the menu bar icon and its events. */
export const isDesktop = isNativeApp && !isMobileApp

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
