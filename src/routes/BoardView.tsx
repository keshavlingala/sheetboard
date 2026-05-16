import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Plus,
  Settings2,
  Share2,
} from "lucide-react"
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { toast } from "sonner"
import { Column } from "@/components/board/Column"
import { SchemaWarning } from "@/components/board/SchemaWarning"
import { TaskCard } from "@/components/board/TaskCard"

// Opened on demand — split out so they don't ship in the board chunk.
const TaskDetailDrawer = lazy(() =>
  import("@/components/board/TaskDetailDrawer").then((m) => ({
    default: m.TaskDetailDrawer,
  }))
)
const QuickAddModal = lazy(() =>
  import("@/components/board/QuickAddModal").then((m) => ({
    default: m.QuickAddModal,
  }))
)
const ManageColumnsDialog = lazy(() =>
  import("@/components/board/ManageColumnsDialog").then((m) => ({
    default: m.ManageColumnsDialog,
  }))
)
const ShareDialog = lazy(() =>
  import("@/components/board/ShareDialog").then((m) => ({
    default: m.ShareDialog,
  }))
)
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { boardQueryKey, useBoard } from "@/hooks/useBoard"
import { useBoardsIndex } from "@/hooks/useBoardsIndex"
import {
  useCreateTask,
  useDeleteTask,
  useMoveTask,
  useRebalanceColumn,
  useUpdateTask,
} from "@/hooks/useTaskMutations"
import {
  gapTooTight,
  orderAtEnd,
  orderAtStart,
  orderBetween,
  ORDER_STEP,
} from "@/lib/order"
import type { BoardData } from "@/lib/sheets"
import { colorForIndex } from "@/lib/templates"
import { useUIStore } from "@/store/uiStore"
import type { ColumnId, Task, TaskRow } from "@/types/task"

export default function BoardView() {
  const { id = "" } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const { boards, touchBoard, removeBoard, renameBoard, setBoardColumns } =
    useBoardsIndex()
  const entry = boards.find((b) => b.sheetId === id)

  const board = useBoard(id, { poll: true })
  const createTask = useCreateTask(id)
  const updateTask = useUpdateTask(id)
  const deleteTask = useDeleteTask(id)
  const moveTask = useMoveTask(id)
  const rebalance = useRebalanceColumn(id)

  const openTaskId = useUIStore((s) => s.openTaskId)
  const openTask = useUIStore((s) => s.openTask)
  const openQuickAdd = useUIStore((s) => s.openQuickAdd)
  const setDragging = useUIStore((s) => s.setDragging)

  const [activeId, setActiveId] = useState<string | null>(null)
  const [manageOpen, setManageOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  // Source column captured at drag start, so drag end can tell a
  // cross-column move (toast-worthy) from a same-column reorder (silent).
  const dragFromColumn = useRef<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  useEffect(() => {
    if (entry) touchBoard(entry.sheetId)
  }, [entry?.sheetId, touchBoard])

  useEffect(() => {
    if (entry && board.data && board.data.title !== entry.title) {
      renameBoard(entry.sheetId, board.data.title)
    }
  }, [entry?.sheetId, entry?.title, board.data?.title, renameBoard])

  useEffect(() => {
    if (!entry || !board.data) return
    const cached = entry.columns
    const fresh = board.data.columns
    const same =
      cached &&
      cached.length === fresh.length &&
      cached.every((c, i) => c.id === fresh[i].id && c.label === fresh[i].label)
    if (!same) setBoardColumns(entry.sheetId, fresh)
  }, [entry?.sheetId, board.data?.columns, setBoardColumns])

  const columns = board.data?.columns ?? []

  const tasksByColumn = useMemo(() => {
    const groups: Record<string, TaskRow[]> = {}
    for (const c of columns) groups[c.id] = []
    if (!board.data) return groups
    const firstId = columns[0]?.id
    for (const t of board.data.tasks) {
      const bucket = groups[t.column] ?? (firstId ? groups[firstId] : undefined)
      if (bucket) bucket.push(t)
    }
    for (const c of columns) {
      groups[c.id].sort((a, b) => a.order - b.order)
    }
    return groups
  }, [board.data, columns])

  const activeTask = useMemo(() => {
    if (!activeId || !board.data) return null
    return board.data.tasks.find((t) => t.id === activeId) ?? null
  }, [activeId, board.data])

  const openedTask = useMemo(() => {
    if (!openTaskId || !board.data) return null
    return board.data.tasks.find((t) => t.id === openTaskId) ?? null
  }, [openTaskId, board.data])

  function handleDragStart(event: DragStartEvent) {
    const startId = String(event.active.id)
    setActiveId(startId)
    setDragging(true)
    const cached = queryClient.getQueryData<BoardData>(boardQueryKey(id))
    dragFromColumn.current =
      cached?.tasks.find((t) => t.id === startId)?.column ?? null
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    queryClient.setQueryData<BoardData>(boardQueryKey(id), (old) => {
      if (!old) return old
      const activeTaskCurrent = old.tasks.find((t) => t.id === active.id)
      if (!activeTaskCurrent) return old

      const overId = String(over.id)
      const isOverColumn = overId.startsWith("col:")
      const destColumn = isOverColumn
        ? (overId.slice(4) as ColumnId)
        : old.tasks.find((t) => t.id === over.id)?.column

      if (!destColumn || activeTaskCurrent.column === destColumn) return old

      return {
        ...old,
        tasks: old.tasks.map((t) =>
          t.id === active.id ? { ...t, column: destColumn } : t
        ),
      }
    })
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)
    setDragging(false)

    const fromColumn = dragFromColumn.current
    dragFromColumn.current = null

    // Dropped in dead space: discard the optimistic column change handleDragOver
    // may have applied, otherwise it lingers in cache until the next poll.
    if (!over) {
      queryClient.invalidateQueries({ queryKey: boardQueryKey(id) })
      return
    }

    const current = queryClient.getQueryData<BoardData>(boardQueryKey(id))
    if (!current) return
    const activeTaskNow = current.tasks.find((t) => t.id === active.id)
    if (!activeTaskNow) return

    const destColumn = activeTaskNow.column
    const movedColumns = fromColumn != null && fromColumn !== destColumn
    const overId = String(over.id)
    const isOverColumn = overId.startsWith("col:")

    const colTasks = current.tasks
      .filter((t) => t.column === destColumn)
      .sort((a, b) => a.order - b.order)

    const activeIndex = colTasks.findIndex((t) => t.id === activeTaskNow.id)
    let overIndex: number
    if (isOverColumn) {
      overIndex = colTasks.length - 1
    } else {
      overIndex = colTasks.findIndex((t) => t.id === over.id)
      if (overIndex === -1) overIndex = colTasks.length - 1
    }

    const rearranged = arrayMove(colTasks, activeIndex, overIndex)
    const newIndex = rearranged.findIndex((t) => t.id === activeTaskNow.id)

    // Same column AND same slot is the only true no-op. A cross-column move
    // must always persist even if the row lands alone (column lives only in
    // the optimistic cache until we write the row).
    if (!movedColumns && newIndex === activeIndex) return

    const prev = newIndex > 0 ? rearranged[newIndex - 1] : null
    const next =
      newIndex < rearranged.length - 1 ? rearranged[newIndex + 1] : null

    let newOrder: number
    if (!prev && !next) {
      newOrder = ORDER_STEP
    } else if (!prev) {
      newOrder = orderAtStart(next!.order)
    } else if (!next) {
      newOrder = orderAtEnd(prev.order)
    } else {
      newOrder = orderBetween(prev.order, next.order)
    }

    // Toast only on a cross-column move; same-column reorders stay silent.
    const notifyIfCrossColumn = () => {
      if (movedColumns) {
        const label =
          columns.find((c) => c.id === destColumn)?.label ?? destColumn
        toast.success(`Moved to ${label}`)
      }
    }

    // Sparse-integer gap collapsed (midpoint would collide with a neighbor):
    // rewrite the whole destination column's orders in one batch instead.
    if (prev && next && gapTooTight(prev.order, next.order)) {
      rebalance.mutate({
        column: destColumn,
        movedTaskId: activeTaskNow.id,
        orderedRows: rearranged,
      })
      notifyIfCrossColumn()
      return
    }

    // Optimistic: snap to the new order immediately (column was already
    // applied by handleDragOver for cross-column drags).
    if (newOrder !== activeTaskNow.order) {
      queryClient.setQueryData<BoardData>(boardQueryKey(id), (old) => {
        if (!old) return old
        return {
          ...old,
          tasks: old.tasks.map((t) =>
            t.id === activeTaskNow.id ? { ...t, order: newOrder } : t
          ),
        }
      })
    }

    moveTask.mutate({
      task: activeTaskNow,
      column: destColumn,
      order: newOrder,
    })

    notifyIfCrossColumn()
  }

  function handleDragCancel() {
    setActiveId(null)
    setDragging(false)
    queryClient.invalidateQueries({ queryKey: boardQueryKey(id) })
  }

  if (!entry) {
    return <UnknownBoard sheetId={id} onRemove={() => removeBoard(id)} />
  }

  const title = board.data?.title ?? entry.title

  return (
    <div className="px-6 py-6">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-22 font-medium tracking-tight">{title}</h1>
          <p className="mt-1 text-13 text-text-2">
            {board.isLoading && !board.data
              ? "Loading tasks…"
              : `${board.data?.tasks.length ?? 0} task${
                  (board.data?.tasks.length ?? 0) === 1 ? "" : "s"
                }`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openQuickAdd()}
          >
            <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Quick add
            <kbd className="ml-2 rounded-sb-sm border border-sb-border bg-surface-2 px-1.5 py-0.5 text-13 tabular-nums">
              ⌘K
            </kbd>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Share
          </Button>
          <Button variant="outline" asChild size="sm">
            <a
              href={`https://docs.google.com/spreadsheets/d/${entry.sheetId}/edit`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="mr-2 h-4 w-4" strokeWidth={1.5} />
              Open in Google Sheets
            </a>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Board options">
                <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setManageOpen(true)}>
                <Settings2 className="mr-2 h-4 w-4" strokeWidth={1.5} />
                Manage columns
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {board.isError && (
        <div className="mb-4 flex items-start gap-2 rounded-sb-md border border-destructive/40 bg-destructive/10 p-3 text-13 text-destructive">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.5}
          />
          <span>
            {board.error instanceof Error
              ? board.error.message
              : "Could not load this sheet"}
          </span>
        </div>
      )}

      {board.data && !board.data.schemaOk && (
        <SchemaWarning sheetId={id} warnings={board.data.warnings} />
      )}

      {board.isLoading && !board.data && (
        <div className="grid place-items-center py-12 text-text-2">
          <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
        </div>
      )}

      {board.data?.schemaOk && board.data.tasks.length === 0 && (
        <p className="mb-4 text-13 text-text-2">
          No tasks yet — press{" "}
          <kbd className="rounded-sb-sm border border-sb-border bg-surface-2 px-1.5 py-0.5 text-13 tabular-nums">
            ⌘K
          </kbd>{" "}
          to add your first one.
        </p>
      )}

      {board.data?.schemaOk && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="-mx-6 overflow-x-auto px-6 pb-2 sb-scroll">
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: `repeat(${Math.max(
                  1,
                  columns.length
                )}, minmax(260px, 1fr))`,
              }}
            >
              {columns.map((col, idx) => (
              <Column
                key={col.id}
                id={col.id}
                title={col.label}
                color={colorForIndex(idx)}
                tasks={tasksByColumn[col.id] ?? []}
                onAdd={(title) =>
                  createTask.mutate({ title, column: col.id })
                }
                onOpenTask={(task) => openTask(task.id)}
                onToggleStar={(task) =>
                  updateTask.mutate({
                    task,
                    patch: { starred: !task.starred },
                  })
                }
                onDelete={(task) => {
                  if (task._row < 0) return
                  deleteTask.mutate(task)
                }}
              />
            ))}
            </div>
          </div>
          <DragOverlay>
            {activeTask ? (
              <div className="rotate-1 shadow-elev-3">
                <TaskCard
                  task={activeTask}
                  onOpen={() => undefined}
                  onToggleStar={() => undefined}
                  onDelete={() => undefined}
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <Suspense fallback={null}>
        <TaskDetailDrawer
          sheetId={id}
          task={openedTask}
          onPatch={(task, patch) => updateTask.mutate({ task, patch })}
          onDelete={(task) => {
            if (task._row >= 0) deleteTask.mutate(task)
          }}
        />

        <QuickAddModal
          sheetId={id}
          onCreate={async ({ title, column }) => {
            await createTask.mutateAsync({ title, column })
          }}
        />

        <ManageColumnsDialog
          sheetId={id}
          open={manageOpen}
          onOpenChange={setManageOpen}
        />

        <ShareDialog
          sheetId={entry.sheetId}
          title={title}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      </Suspense>
    </div>
  )
}

function UnknownBoard({
  sheetId,
  onRemove,
}: {
  sheetId: string
  onRemove: () => void
}) {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-6">
      <div className="text-center">
        <AlertCircle
          className="mx-auto h-8 w-8 text-text-3"
          strokeWidth={1.5}
        />
        <h1 className="mt-3 text-16 font-medium">Board not in your list</h1>
        <p className="mt-1 text-13 text-text-2">
          We don't have{" "}
          <code className="rounded-sb-sm bg-surface-2 px-1.5 py-0.5">
            {sheetId}
          </code>{" "}
          in your boards index.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" asChild>
            <Link to="/boards">Back to boards</Link>
          </Button>
          <Button variant="ghost" onClick={onRemove}>
            Remove from your boards
          </Button>
        </div>
      </div>
    </div>
  )
}

// Re-export so the type-import-only path doesn't trip the linter.
export type { Task }
