/** True when running inside the Tauri desktop app (macOS build) rather than a browser. */
export const isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
