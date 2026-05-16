import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import type { BoardColumn, BoardEntry } from "@/types/board"

interface BoardsState {
  boardsByUser: Record<string, BoardEntry[]>
  add: (userKey: string, entry: BoardEntry) => void
  remove: (userKey: string, sheetId: string) => void
  touch: (userKey: string, sheetId: string) => void
  rename: (userKey: string, sheetId: string, title: string) => void
  setColumns: (
    userKey: string,
    sheetId: string,
    columns: BoardColumn[]
  ) => void
}

export const useBoardsStore = create<BoardsState>()(
  persist(
    (set) => ({
      boardsByUser: {},
      add: (userKey, entry) =>
        set((state) => {
          const existing = state.boardsByUser[userKey] ?? []
          if (existing.some((b) => b.sheetId === entry.sheetId)) {
            return {
              boardsByUser: {
                ...state.boardsByUser,
                [userKey]: existing.map((b) =>
                  b.sheetId === entry.sheetId
                    ? {
                        ...b,
                        lastOpened: entry.lastOpened,
                        title: entry.title,
                        columns: entry.columns ?? b.columns,
                      }
                    : b
                ),
              },
            }
          }
          return {
            boardsByUser: {
              ...state.boardsByUser,
              [userKey]: [entry, ...existing],
            },
          }
        }),
      remove: (userKey, sheetId) =>
        set((state) => ({
          boardsByUser: {
            ...state.boardsByUser,
            [userKey]: (state.boardsByUser[userKey] ?? []).filter(
              (b) => b.sheetId !== sheetId
            ),
          },
        })),
      touch: (userKey, sheetId) =>
        set((state) => {
          const now = new Date().toISOString()
          return {
            boardsByUser: {
              ...state.boardsByUser,
              [userKey]: (state.boardsByUser[userKey] ?? []).map((b) =>
                b.sheetId === sheetId ? { ...b, lastOpened: now } : b
              ),
            },
          }
        }),
      rename: (userKey, sheetId, title) =>
        set((state) => ({
          boardsByUser: {
            ...state.boardsByUser,
            [userKey]: (state.boardsByUser[userKey] ?? []).map((b) =>
              b.sheetId === sheetId ? { ...b, title } : b
            ),
          },
        })),
      setColumns: (userKey, sheetId, columns) =>
        set((state) => ({
          boardsByUser: {
            ...state.boardsByUser,
            [userKey]: (state.boardsByUser[userKey] ?? []).map((b) =>
              b.sheetId === sheetId ? { ...b, columns } : b
            ),
          },
        })),
    }),
    {
      name: "sb:boards",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    }
  )
)
