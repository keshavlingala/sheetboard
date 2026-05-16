import { useDroppable } from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { Plus, X } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { TaskCard } from "@/components/board/TaskCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ColumnId, TaskRow } from "@/types/task"

interface ColumnProps {
  id: ColumnId
  title: string
  color: string
  tasks: TaskRow[]
  onAdd: (title: string) => void
  onOpenTask: (task: TaskRow) => void
  onToggleStar: (task: TaskRow) => void
  onDelete: (task: TaskRow) => void
}

export function Column({
  id,
  title,
  color,
  tasks,
  onAdd,
  onOpenTask,
  onToggleStar,
  onDelete,
}: ColumnProps) {
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const { setNodeRef, isOver } = useDroppable({
    id: `col:${id}`,
    data: { type: "column", column: id },
  })

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  function commit() {
    const value = draft.trim()
    if (value) onAdd(value)
    setDraft("")
    setAdding(false)
  }

  const headerStyle: CSSProperties = {
    backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
  }
  const dotStyle: CSSProperties = { backgroundColor: color }

  return (
    <section
      className="flex flex-col rounded-sb-md border border-sb-border bg-surface p-3"
      data-column-id={id}
    >
      <header
        className="mb-3 flex items-center gap-2 rounded-sb-sm px-2 py-1.5"
        style={headerStyle}
      >
        <span
          aria-hidden
          className="h-1.5 w-1.5 rounded-full"
          style={dotStyle}
        />
        <span className="text-13 font-medium">{title}</span>
        <span className="ml-auto text-13 text-text-3">{tasks.length}</span>
      </header>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={cn(
            "space-y-2 sb-scroll min-h-[60px] rounded-sb-sm sb-anim",
            isOver && "bg-brand-soft/40"
          )}
        >
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onOpen={() => onOpenTask(task)}
              onToggleStar={() => onToggleStar(task)}
              onDelete={() => onDelete(task)}
            />
          ))}
        </div>
      </SortableContext>

      <div className="mt-2">
        {adding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              commit()
            }}
            className="flex items-center gap-1"
          >
            <Input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setDraft("")
                  setAdding(false)
                }
              }}
              placeholder="Task title…"
              className="h-8 text-13"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 shrink-0"
              onClick={() => {
                setDraft("")
                setAdding(false)
              }}
              aria-label="Cancel"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex w-full items-center gap-1.5 rounded-sb-sm px-2 py-1.5 text-13 text-text-3 sb-anim hover:bg-surface-2 hover:text-text"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            Add task
          </button>
        )}
      </div>
    </section>
  )
}
