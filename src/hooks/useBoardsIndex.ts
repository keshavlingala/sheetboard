import { useMemo } from "react"
import { useAuthStore } from "@/store/authStore"
import { useBoardsStore } from "@/store/boardsStore"
import type { BoardColumn, BoardEntry } from "@/types/board"

// Stable empty-array reference so the zustand selector returns the same
// identity when this user has no boards — otherwise React sees a "new"
// value on every render and infinite-loops.
const EMPTY: readonly BoardEntry[] = Object.freeze([])

export function useBoardsIndex() {
  const userKey = useAuthStore((s) => s.user?.sub ?? "")
  const boards = useBoardsStore(
    (s) => s.boardsByUser[userKey] ?? (EMPTY as BoardEntry[])
  )

  const actions = useMemo(() => {
    const store = useBoardsStore.getState()
    return {
      addBoard: (entry: BoardEntry) => store.add(userKey, entry),
      removeBoard: (sheetId: string) => store.remove(userKey, sheetId),
      touchBoard: (sheetId: string) => store.touch(userKey, sheetId),
      renameBoard: (sheetId: string, title: string) =>
        store.rename(userKey, sheetId, title),
      setBoardColumns: (sheetId: string, columns: BoardColumn[]) =>
        store.setColumns(userKey, sheetId, columns),
    }
  }, [userKey])

  return { boards, ...actions }
}
