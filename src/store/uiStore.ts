import { create } from "zustand"
import type { ColumnId } from "@/types/task"

interface UIState {
  isDragging: boolean
  setDragging: (dragging: boolean) => void

  openTaskId: string | null
  openTask: (id: string) => void
  closeTask: () => void

  quickAddOpen: boolean
  // null means "default to the board's first column" — resolved at use site.
  quickAddColumn: ColumnId | null
  openQuickAdd: (column?: ColumnId) => void
  closeQuickAdd: () => void

  shortcutsOpen: boolean
  openShortcuts: () => void
  closeShortcuts: () => void
}

export const useUIStore = create<UIState>((set) => ({
  isDragging: false,
  setDragging: (dragging) => set({ isDragging: dragging }),

  openTaskId: null,
  openTask: (id) => set({ openTaskId: id }),
  closeTask: () => set({ openTaskId: null }),

  quickAddOpen: false,
  quickAddColumn: null,
  openQuickAdd: (column) =>
    set(() => ({
      quickAddOpen: true,
      quickAddColumn: column ?? null,
    })),
  closeQuickAdd: () => set({ quickAddOpen: false, quickAddColumn: null }),

  shortcutsOpen: false,
  openShortcuts: () => set({ shortcutsOpen: true }),
  closeShortcuts: () => set({ shortcutsOpen: false }),
}))
