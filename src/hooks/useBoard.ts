import { useQuery } from "@tanstack/react-query"
import { fetchBoard, type BoardData } from "@/lib/sheets"
import { useUIStore } from "@/store/uiStore"

export const boardQueryKey = (sheetId: string) =>
  ["board", sheetId] as const

interface UseBoardOptions {
  poll?: boolean
}

// 401/403/404 won't fix themselves on the next tick — the user has to
// re-pick or re-share the sheet. Polling these just floods 404s.
function isUnrecoverable(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status
  return status === 401 || status === 403 || status === 404
}

export function useBoard(sheetId: string, opts: UseBoardOptions = {}) {
  const { poll = true } = opts
  const isDragging = useUIStore((s) => s.isDragging)
  return useQuery<BoardData>({
    queryKey: boardQueryKey(sheetId),
    queryFn: () => fetchBoard(sheetId),
    enabled: Boolean(sheetId),
    // Pause polling during an active drag so the cache doesn't get
    // overwritten under the user's mouse, and stop entirely once a board is
    // unreadable. A manual invalidate (e.g. after re-picking the sheet)
    // clears the error and resumes the poll.
    refetchInterval: (query) => {
      if (
        query.state.status === "error" &&
        isUnrecoverable(query.state.error)
      ) {
        return false
      }
      return poll && !isDragging ? 5_000 : false
    },
    refetchIntervalInBackground: false,
    staleTime: 1_000,
  })
}
