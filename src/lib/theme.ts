export type Theme = "light" | "dark"

const STORAGE_KEY = "sb:theme"

export function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light"
  const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null
  if (stored === "light" || stored === "dark") return stored
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* localStorage unavailable — ignore */
  }
}

export function toggleTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark"
}
