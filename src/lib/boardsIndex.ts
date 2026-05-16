// Plain-function facade over the Zustand-backed boards store.
// Use these helpers when you're outside of React (effects, mutations).
// Inside React, prefer the `useBoardsIndex` hook for reactivity.

import { useBoardsStore } from "@/store/boardsStore"
import type { BoardEntry } from "@/types/board"

export function listBoards(userKey: string): BoardEntry[] {
  return useBoardsStore.getState().boardsByUser[userKey] ?? []
}

export function addBoard(userKey: string, entry: BoardEntry): void {
  useBoardsStore.getState().add(userKey, entry)
}

export function removeBoard(userKey: string, sheetId: string): void {
  useBoardsStore.getState().remove(userKey, sheetId)
}

export function touchBoard(userKey: string, sheetId: string): void {
  useBoardsStore.getState().touch(userKey, sheetId)
}

export function renameBoard(
  userKey: string,
  sheetId: string,
  title: string
): void {
  useBoardsStore.getState().rename(userKey, sheetId, title)
}
