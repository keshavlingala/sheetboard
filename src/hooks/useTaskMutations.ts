import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { boardQueryKey } from "@/hooks/useBoard"
import { ORDER_STEP, orderAtEnd, orderAtStart, orderBetween } from "@/lib/order"
import {
  appendTask,
  batchWriteOrders,
  deleteTaskRow,
  updateTaskRow,
  type BoardData,
} from "@/lib/sheets"
import { useAuthStore } from "@/store/authStore"
import { useSyncStore } from "@/store/syncStore"
import type { ColumnId, Task, TaskRow } from "@/types/task"

function newTaskId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function buildOptimisticRow(input: {
  id?: string
  title: string
  column: ColumnId
  order: number
}): TaskRow {
  const now = new Date().toISOString()
  const email = useAuthStore.getState().user?.email ?? ""
  return {
    id: input.id ?? `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: input.title,
    column: input.column,
    order: input.order,
    starred: false,
    description: "",
    createdAt: now,
    updatedAt: now,
    updatedBy: email,
    _row: -1,
  }
}

// --- Create ---

export interface CreateTaskInput {
  title: string
  column: ColumnId
}

export function useCreateTask(sheetId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateTaskInput): Promise<TaskRow> => {
      const board = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      const maxOrder = (board?.tasks ?? [])
        .filter((t) => t.column === input.column)
        .reduce<number | null>((m, t) => (m == null ? t.order : Math.max(m, t.order)), null)
      const now = new Date().toISOString()
      const email = useAuthStore.getState().user?.email ?? ""
      const task: Task = {
        id: newTaskId(),
        title: input.title.trim() || "Untitled",
        column: input.column,
        order: orderAtEnd(maxOrder),
        starred: false,
        description: "",
        createdAt: now,
        updatedAt: now,
        updatedBy: email,
      }
      return appendTask(sheetId, task)
    },
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: boardQueryKey(sheetId) })
      const prev = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      let optimisticId: string | null = null
      if (prev) {
        const maxOrder = prev.tasks
          .filter((t) => t.column === input.column)
          .reduce<number | null>(
            (m, t) => (m == null ? t.order : Math.max(m, t.order)),
            null
          )
        const optimistic = buildOptimisticRow({
          title: input.title.trim() || "Untitled",
          column: input.column,
          order: orderAtEnd(maxOrder),
        })
        optimisticId = optimistic.id
        qc.setQueryData<BoardData>(boardQueryKey(sheetId), {
          ...prev,
          tasks: [...prev.tasks, optimistic],
        })
      }
      return { prev, optimisticId }
    },
    onSuccess: (real, _input, context) => {
      qc.setQueryData<BoardData>(boardQueryKey(sheetId), (old) => {
        if (!old) return old
        const tasks = context?.optimisticId
          ? old.tasks.filter((t) => t.id !== context.optimisticId)
          : old.tasks
        return { ...old, tasks: [...tasks, real] }
      })
      useSyncStore.getState().reportSuccess()
    },
    onError: (err, _input, context) => {
      if (context?.prev) qc.setQueryData(boardQueryKey(sheetId), context.prev)
      qc.invalidateQueries({ queryKey: boardQueryKey(sheetId) })
      const message = err instanceof Error ? err.message : "Could not add task"
      useSyncStore.getState().reportError(message)
      toast.error(message)
    },
  })
}

// --- Update ---

export interface UpdateTaskInput {
  task: TaskRow
  patch: Partial<Omit<Task, "id" | "createdAt">>
}

export function useUpdateTask(sheetId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ task, patch }: UpdateTaskInput): Promise<void> => {
      const email = useAuthStore.getState().user?.email ?? task.updatedBy
      const merged: Task = {
        ...task,
        ...patch,
        updatedAt: new Date().toISOString(),
        updatedBy: email,
      }
      await updateTaskRow(sheetId, task._row, merged)
    },
    onMutate: async ({ task, patch }) => {
      await qc.cancelQueries({ queryKey: boardQueryKey(sheetId) })
      const prev = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      if (prev) {
        const email = useAuthStore.getState().user?.email ?? task.updatedBy
        qc.setQueryData<BoardData>(boardQueryKey(sheetId), {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === task.id
              ? {
                  ...t,
                  ...patch,
                  updatedAt: new Date().toISOString(),
                  updatedBy: email,
                }
              : t
          ),
        })
      }
      return { prev }
    },
    onSuccess: () => {
      useSyncStore.getState().reportSuccess()
    },
    onError: (err, _input, context) => {
      if (context?.prev) qc.setQueryData(boardQueryKey(sheetId), context.prev)
      qc.invalidateQueries({ queryKey: boardQueryKey(sheetId) })
      const message =
        err instanceof Error ? err.message : "Could not update task"
      useSyncStore.getState().reportError(message)
      toast.error(message)
    },
  })
}

// --- Delete ---

export function useDeleteTask(sheetId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (task: TaskRow): Promise<void> => {
      const board = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      const tabId = board?.tasksTabId
      if (tabId == null) {
        throw new Error('Cannot delete — missing "tasks" tab id')
      }
      await deleteTaskRow(sheetId, task._row, tabId)
    },
    onMutate: async (task) => {
      await qc.cancelQueries({ queryKey: boardQueryKey(sheetId) })
      const prev = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      if (prev) {
        qc.setQueryData<BoardData>(boardQueryKey(sheetId), {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== task.id),
        })
      }
      return { prev }
    },
    onSuccess: () => {
      useSyncStore.getState().reportSuccess()
    },
    onError: (err, _task, context) => {
      if (context?.prev) qc.setQueryData(boardQueryKey(sheetId), context.prev)
      qc.invalidateQueries({ queryKey: boardQueryKey(sheetId) })
      const message =
        err instanceof Error ? err.message : "Could not delete task"
      useSyncStore.getState().reportError(message)
      toast.error(message)
    },
  })
}

// --- Move (for Phase 5 drag, exposed now so the surface is stable) ---

export interface MoveTaskInput {
  task: TaskRow
  column: ColumnId
  /** Order value. Compute via orderBetween / orderAtEnd / orderAtStart. */
  order: number
}

export function useMoveTask(sheetId: string) {
  const update = useUpdateTask(sheetId)
  return {
    ...update,
    mutate: (input: MoveTaskInput) =>
      update.mutate({
        task: input.task,
        patch: { column: input.column, order: input.order },
      }),
    mutateAsync: (input: MoveTaskInput) =>
      update.mutateAsync({
        task: input.task,
        patch: { column: input.column, order: input.order },
      }),
  }
}

// --- Rebalance (drag landed in a gap too tight for a unique midpoint) ---

export interface RebalanceInput {
  /** Destination column id (the moved task ends up here). */
  column: ColumnId
  /** The task being dragged — it also needs its column id rewritten. */
  movedTaskId: string
  /**
   * Destination column's tasks in their final visual order (post arrayMove).
   * Orders are reassigned to (index + 1) * ORDER_STEP.
   */
  orderedRows: TaskRow[]
}

export function useRebalanceColumn(sheetId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      column,
      movedTaskId,
      orderedRows,
    }: RebalanceInput): Promise<void> => {
      await batchWriteOrders(
        sheetId,
        orderedRows.map((t, i) => ({
          row: t._row,
          order: (i + 1) * ORDER_STEP,
          column: t.id === movedTaskId ? column : undefined,
        }))
      )
    },
    onMutate: async ({ column, movedTaskId, orderedRows }) => {
      await qc.cancelQueries({ queryKey: boardQueryKey(sheetId) })
      const prev = qc.getQueryData<BoardData>(boardQueryKey(sheetId))
      if (prev) {
        const nextOrder = new Map(
          orderedRows.map((t, i) => [t.id, (i + 1) * ORDER_STEP])
        )
        qc.setQueryData<BoardData>(boardQueryKey(sheetId), {
          ...prev,
          tasks: prev.tasks.map((t) => {
            const o = nextOrder.get(t.id)
            if (o == null) return t
            return {
              ...t,
              order: o,
              column: t.id === movedTaskId ? column : t.column,
            }
          }),
        })
      }
      return { prev }
    },
    onSuccess: () => {
      useSyncStore.getState().reportSuccess()
    },
    onError: (err, _input, context) => {
      if (context?.prev) qc.setQueryData(boardQueryKey(sheetId), context.prev)
      qc.invalidateQueries({ queryKey: boardQueryKey(sheetId) })
      const message =
        err instanceof Error ? err.message : "Could not reorder column"
      useSyncStore.getState().reportError(message)
      toast.error(message)
    },
  })
}

export { orderAtEnd, orderAtStart, orderBetween }
