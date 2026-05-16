import { AlertCircle } from "lucide-react"
import { lazy, Suspense, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { BoardCard } from "@/components/boards/BoardCard"
import { NewBoardCard } from "@/components/boards/NewBoardCard"
import { PickExistingSheet } from "@/components/boards/PickExistingSheet"

const NewBoardDialog = lazy(() =>
  import("@/components/boards/NewBoardDialog").then((m) => ({
    default: m.NewBoardDialog,
  }))
)
import { useBoardsIndex } from "@/hooks/useBoardsIndex"
import type { BoardColumn } from "@/types/board"

export default function BoardsHome() {
  const navigate = useNavigate()
  const { boards, addBoard, removeBoard, touchBoard } = useBoardsIndex()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sortedBoards = useMemo(
    () =>
      [...boards].sort((a, b) =>
        a.lastOpened < b.lastOpened ? 1 : a.lastOpened > b.lastOpened ? -1 : 0
      ),
    [boards]
  )

  function handleCreated(board: {
    sheetId: string
    title: string
    columns: BoardColumn[]
  }) {
    const now = new Date().toISOString()
    addBoard({
      sheetId: board.sheetId,
      title: board.title,
      createdAt: now,
      lastOpened: now,
      columns: board.columns,
    })
    setError(null)
    toast.success("Board created")
    navigate(`/board/${board.sheetId}`)
  }

  function handlePicked(picked: { sheetId: string; title: string }) {
    const now = new Date().toISOString()
    addBoard({
      sheetId: picked.sheetId,
      title: picked.title,
      createdAt: now,
      lastOpened: now,
    })
    setError(null)
    touchBoard(picked.sheetId)
    navigate(`/board/${picked.sheetId}`)
  }

  const isEmpty = sortedBoards.length === 0

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6">
        <h1 className="text-22 font-medium tracking-tight">Your boards</h1>
        <p className="mt-1 text-13 text-text-2">
          Each board is a Google Sheet in your Drive. We never see your data.
        </p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-sb border border-sb-border bg-destructive/10 p-3 text-13 text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      {isEmpty ? (
        <div className="mx-auto flex max-w-xl flex-col items-center py-12 text-center">
          <h2 className="text-16 font-medium">Start your first board</h2>
          <p className="mt-1 text-13 text-text-2">
            Create a fresh Google Sheet or open one you already have. Your data
            stays in your Drive.
          </p>
          <div className="mt-6 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <NewBoardCard onClick={() => setDialogOpen(true)} />
            <PickExistingSheet onPicked={handlePicked} onError={setError} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NewBoardCard onClick={() => setDialogOpen(true)} />
          <PickExistingSheet onPicked={handlePicked} onError={setError} />
          {sortedBoards.map((board) => (
            <BoardCard
              key={board.sheetId}
              board={board}
              onRemove={removeBoard}
            />
          ))}
        </div>
      )}

      <Suspense fallback={null}>
        <NewBoardDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onCreated={handleCreated}
        />
      </Suspense>
    </div>
  )
}
