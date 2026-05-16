import { formatDistanceToNow } from "date-fns"
import { ExternalLink, Star, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useBoard } from "@/hooks/useBoard"
import { cn } from "@/lib/utils"
import { useUIStore } from "@/store/uiStore"
import type { ColumnId, Task, TaskRow } from "@/types/task"

interface TaskDetailDrawerProps {
  sheetId: string
  task: TaskRow | null
  onPatch: (task: TaskRow, patch: Partial<Task>) => void
  onDelete: (task: TaskRow) => void
}

export function TaskDetailDrawer({
  sheetId,
  task,
  onPatch,
  onDelete,
}: TaskDetailDrawerProps) {
  const openTaskId = useUIStore((s) => s.openTaskId)
  const closeTask = useUIStore((s) => s.closeTask)
  const open = Boolean(openTaskId)
  const board = useBoard(sheetId, { poll: false })
  const columns = board.data?.columns ?? []

  const [titleDraft, setTitleDraft] = useState("")
  const [descDraft, setDescDraft] = useState("")

  useEffect(() => {
    if (task) {
      setTitleDraft(task.title)
      setDescDraft(task.description)
    }
  }, [task?.id])

  if (!task) {
    return (
      <Sheet open={open} onOpenChange={(o) => (o ? null : closeTask())}>
        <SheetContent
          side="right"
          className="w-[min(480px,100vw)] sm:max-w-[480px]"
        >
          <SheetHeader>
            <SheetTitle className="text-16">Task not found</SheetTitle>
          </SheetHeader>
          <p className="mt-2 text-13 text-text-2">
            The task may have been removed by another collaborator.
          </p>
        </SheetContent>
      </Sheet>
    )
  }

  const updated = (() => {
    if (!task.updatedAt) return null
    try {
      return formatDistanceToNow(new Date(task.updatedAt), { addSuffix: true })
    } catch {
      return null
    }
  })()

  return (
    <Sheet open={open} onOpenChange={(o) => (o ? null : closeTask())}>
      <SheetContent
        side="right"
        className="flex w-[min(480px,100vw)] flex-col gap-0 sm:max-w-[480px]"
      >
        <SheetHeader className="border-b border-sb-border pb-3">
          <SheetTitle className="sr-only">Edit task</SheetTitle>
          <div className="flex items-center gap-2">
            <Select
              value={task.column}
              onValueChange={(v) => onPatch(task, { column: v as ColumnId })}
            >
              <SelectTrigger className="h-8 w-[160px] text-13">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {columns.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className={cn(
                "h-8 w-8 text-text-3 hover:text-progress",
                task.starred && "text-progress"
              )}
              aria-label={task.starred ? "Unstar task" : "Star task"}
              onClick={() => onPatch(task, { starred: !task.starred })}
            >
              <Star
                className="h-4 w-4"
                strokeWidth={1.5}
                fill={task.starred ? "currentColor" : "none"}
              />
            </Button>
            <a
              href={`https://docs.google.com/spreadsheets/d/${sheetId}/edit`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-sb-sm text-text-3 hover:bg-surface-2 hover:text-text"
              aria-label="Open spreadsheet"
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
            </a>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto py-4 sb-scroll">
          <Input
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              const v = titleDraft.trim()
              if (v && v !== task.title) onPatch(task, { title: v })
              else setTitleDraft(task.title)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                ;(e.target as HTMLInputElement).blur()
              }
            }}
            placeholder="Title"
            className="h-10 border-0 bg-transparent px-0 text-16 font-medium shadow-none focus-visible:ring-0"
          />

          <Textarea
            value={descDraft}
            onChange={(e) => setDescDraft(e.target.value)}
            onBlur={() => {
              if (descDraft !== task.description)
                onPatch(task, { description: descDraft })
            }}
            placeholder="Add a description…"
            className="min-h-[160px] resize-y border-sb-border bg-surface-2/40 text-14 sb-scroll"
          />

          <dl className="space-y-2 border-t border-sb-border pt-4 text-13">
            <div className="flex justify-between gap-2">
              <dt className="text-text-3">Last update</dt>
              <dd className="text-text-2">
                {updated ?? "—"}
                {task.updatedBy ? ` · ${task.updatedBy}` : ""}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-text-3">Created</dt>
              <dd className="text-text-2">{task.createdAt || "—"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-text-3">Task ID</dt>
              <dd className="font-mono text-text-3 text-13">
                {task.id.slice(0, 8)}…
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center justify-between border-t border-sb-border pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={task._row < 0}
            onClick={() => {
              onDelete(task)
              closeTask()
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Delete task
          </Button>
          <Button type="button" size="sm" onClick={closeTask}>
            Done
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
