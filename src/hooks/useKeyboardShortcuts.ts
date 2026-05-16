import { useEffect } from "react"
import { useUIStore } from "@/store/uiStore"

function isTextInput(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  )
}

interface ShortcutOptions {
  onQuickAdd?: () => void
}

export function useKeyboardShortcuts(opts: ShortcutOptions = {}) {
  const { onQuickAdd } = opts

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      // Cmd/Ctrl + K → quick add
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (onQuickAdd) onQuickAdd()
        else useUIStore.getState().openQuickAdd()
        return
      }

      // Esc → close any open overlay
      if (e.key === "Escape") {
        const s = useUIStore.getState()
        if (s.shortcutsOpen) {
          s.closeShortcuts()
          return
        }
        if (s.quickAddOpen) {
          s.closeQuickAdd()
          return
        }
        if (s.openTaskId) {
          s.closeTask()
          return
        }
      }

      // Single-key bindings — ignore while typing
      if (isTextInput(e.target)) return

      // ? → toggle the shortcuts cheat-sheet
      if (e.key === "?") {
        e.preventDefault()
        const s = useUIStore.getState()
        if (s.shortcutsOpen) s.closeShortcuts()
        else s.openShortcuts()
      }
    }

    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [onQuickAdd])
}
