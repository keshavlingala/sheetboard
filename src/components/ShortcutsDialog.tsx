import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useUIStore } from "@/store/uiStore"

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ["⌘", "K"], label: "Quick add a task" },
  { keys: ["Esc"], label: "Close the open drawer or modal" },
  { keys: ["?"], label: "Show this list" },
]

export function ShortcutsDialog() {
  const open = useUIStore((s) => s.shortcutsOpen)
  const closeShortcuts = useUIStore((s) => s.closeShortcuts)

  return (
    <Dialog open={open} onOpenChange={(v) => !v && closeShortcuts()}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle className="text-16 font-medium">
            Keyboard shortcuts
          </DialogTitle>
          <DialogDescription className="text-13 text-text-2">
            Work faster without leaving the keyboard.
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-y divide-sb-border">
          {SHORTCUTS.map((s) => (
            <li
              key={s.label}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <span className="text-13 text-text-2">{s.label}</span>
              <span className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-sb-sm border border-sb-border bg-surface-2 px-1.5 py-0.5 text-13 tabular-nums"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
