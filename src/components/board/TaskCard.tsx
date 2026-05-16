import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Star, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { TaskRow } from "@/types/task"

interface TaskCardProps {
  task: TaskRow
  onOpen: () => void
  onToggleStar: () => void
  onDelete: () => void
}

export function TaskCard({
  task,
  onOpen,
  onToggleStar,
  onDelete,
}: TaskCardProps) {
  const isOptimistic = task._row < 0

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "task", column: task.column, order: task.order },
    disabled: isOptimistic,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        // Buttons inside stop their own clicks; this opens the drawer.
        if (e.defaultPrevented) return
        onOpen()
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen()
        }
      }}
      role="button"
      tabIndex={0}
      className={cn(
        "group relative cursor-pointer rounded-sb-sm border border-sb-border bg-surface p-3 shadow-elev-1 sb-anim hover:border-sb-border-strong",
        isDragging && "opacity-50",
        isOptimistic && "opacity-70"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onToggleStar()
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded text-text-3 sb-anim hover:text-progress",
            task.starred && "text-progress"
          )}
          aria-label={task.starred ? "Unstar task" : "Star task"}
        >
          <Star
            className="h-4 w-4"
            strokeWidth={1.5}
            fill={task.starred ? "currentColor" : "none"}
          />
        </button>
        <p className="flex-1 break-words text-14 leading-snug text-text">
          {task.title}
        </p>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          aria-label="Delete task"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onDelete()
          }}
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Button>
      </div>
    </div>
  )
}
