import { Loader2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useBoard } from "@/hooks/useBoard"
import { useUIStore } from "@/store/uiStore"
import type { ColumnId } from "@/types/task"

interface QuickAddModalProps {
  sheetId: string
  onCreate: (input: { title: string; column: ColumnId }) => Promise<unknown>
}

export function QuickAddModal({ sheetId, onCreate }: QuickAddModalProps) {
  const open = useUIStore((s) => s.quickAddOpen)
  const close = useUIStore((s) => s.closeQuickAdd)
  const requestedColumn = useUIStore((s) => s.quickAddColumn)
  const board = useBoard(sheetId, { poll: false })
  const columns = useMemo(() => board.data?.columns ?? [], [board.data])
  const fallback = columns[0]?.id ?? ""
  const initialColumn = requestedColumn ?? fallback

  const [title, setTitle] = useState("")
  const [column, setColumn] = useState<ColumnId>(initialColumn)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setTitle("")
      setColumn(requestedColumn ?? fallback)
      setSubmitting(false)
      const t = setTimeout(() => inputRef.current?.focus(), 50)
      return () => clearTimeout(t)
    }
  }, [open, requestedColumn, fallback])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    const value = title.trim()
    if (!value || !column) return
    setSubmitting(true)
    try {
      await onCreate({ title: value, column })
      close()
    } catch {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : close())}>
      <DialogContent className="top-[20%] translate-y-0 sm:max-w-[460px]">
        <DialogTitle className="sr-only">Quick add task</DialogTitle>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            className="h-11 text-16"
          />
          <div className="flex items-center gap-2">
            <Select
              value={column}
              onValueChange={(v) => setColumn(v as ColumnId)}
              disabled={columns.length === 0}
            >
              <SelectTrigger className="h-9 w-[160px] text-13">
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
            <div className="ml-auto flex items-center gap-2 text-13 text-text-3">
              <kbd className="rounded-sb-sm border border-sb-border bg-surface-2 px-1.5 py-0.5 text-13 tabular-nums">
                ↵
              </kbd>
              <span>add</span>
              <kbd className="rounded-sb-sm border border-sb-border bg-surface-2 px-1.5 py-0.5 text-13 tabular-nums">
                Esc
              </kbd>
              <span>cancel</span>
            </div>
            <Button type="submit" disabled={submitting || !title.trim() || !column}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
