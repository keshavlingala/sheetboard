import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowDown, ArrowUp, GripVertical, Loader2, Plus, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { boardQueryKey, useBoard } from "@/hooks/useBoard"
import { useBoardsIndex } from "@/hooks/useBoardsIndex"
import {
  reassignTaskColumn,
  updateBoardColumns,
  type BoardData,
} from "@/lib/sheets"
import {
  colorForIndex,
  newColumnId,
  slugifyLabel,
} from "@/lib/templates"
import type { BoardColumn } from "@/types/board"

interface ManageColumnsDialogProps {
  sheetId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface DraftColumn extends BoardColumn {
  isNew?: boolean
}

export function ManageColumnsDialog({
  sheetId,
  open,
  onOpenChange,
}: ManageColumnsDialogProps) {
  const qc = useQueryClient()
  const board = useBoard(sheetId, { poll: false })
  const existingColumns = board.data?.columns ?? []
  const tasks = board.data?.tasks ?? []
  const { setBoardColumns } = useBoardsIndex()

  const [draft, setDraft] = useState<DraftColumn[]>([])

  useEffect(() => {
    if (open) setDraft(existingColumns.map((c) => ({ ...c })))
  }, [open, board.data?.sheetId])

  const save = useMutation({
    mutationFn: async () => {
      const cleaned: BoardColumn[] = []
      const seen = new Set<string>()
      for (const c of draft) {
        const label = c.label.trim() || "Untitled"
        // For new columns without a stable id, derive from label.
        let id = (c.id ?? "").trim()
        if (!id) id = slugifyLabel(label)
        // Ensure uniqueness
        let unique = id
        let n = 2
        while (seen.has(unique)) unique = `${id}_${n++}`
        seen.add(unique)
        cleaned.push({ id: unique, label })
      }
      if (cleaned.length === 0) throw new Error("Add at least one column")

      // Reassign tasks whose column was deleted.
      const newIds = new Set(cleaned.map((c) => c.id))
      const orphans = tasks.filter((t) => !newIds.has(t.column))
      if (orphans.length > 0) {
        const fallback = cleaned[0].id
        await reassignTaskColumn(
          sheetId,
          orphans.map((t) => t._row).filter((r) => r > 0),
          fallback
        )
      }

      await updateBoardColumns(sheetId, cleaned)
      return cleaned
    },
    onSuccess: (cleaned) => {
      // Update cache immediately so the UI reflects the change without
      // waiting on the next poll.
      qc.setQueryData<BoardData>(boardQueryKey(sheetId), (old) => {
        if (!old) return old
        const newIds = new Set(cleaned.map((c) => c.id))
        const fallback = cleaned[0].id
        return {
          ...old,
          columns: cleaned,
          tasks: old.tasks.map((t) =>
            newIds.has(t.column) ? t : { ...t, column: fallback }
          ),
        }
      })
      setBoardColumns(sheetId, cleaned)
      toast.success("Columns updated")
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not save columns")
    },
  })

  function updateLabel(idx: number, label: string) {
    setDraft((d) => d.map((c, i) => (i === idx ? { ...c, label } : c)))
  }
  function addColumn() {
    setDraft((d) => [
      ...d,
      { id: newColumnId(), label: `Column ${d.length + 1}`, isNew: true },
    ])
  }
  function removeColumn(idx: number) {
    setDraft((d) => d.filter((_, i) => i !== idx))
  }
  function move(idx: number, dir: -1 | 1) {
    setDraft((d) => {
      const next = [...d]
      const j = idx + dir
      if (j < 0 || j >= next.length) return d
      ;[next[idx], next[j]] = [next[j], next[idx]]
      return next
    })
  }

  const orphanCount = (() => {
    const ids = new Set(draft.map((c) => (c.id ?? "").trim()).filter(Boolean))
    if (ids.size === 0) return 0
    return tasks.filter((t) => !ids.has(t.column)).length
  })()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-16 font-medium">
            Manage columns
          </DialogTitle>
          <DialogDescription className="text-13 text-text-2">
            Rename, reorder, add or remove columns. Saved to the spreadsheet's
            <span className="mx-1 rounded-sb-sm bg-surface-2 px-1 py-0.5 font-mono text-13">
              _meta
            </span>
            tab.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 max-h-[55vh] space-y-2 overflow-y-auto pr-1 sb-scroll">
          {draft.map((col, idx) => (
            <div
              key={col.id || `new-${idx}`}
              className="flex items-center gap-2 rounded-sb-sm border border-sb-border bg-surface px-2 py-1.5"
            >
              <GripVertical
                className="h-4 w-4 text-text-3"
                strokeWidth={1.5}
                aria-hidden
              />
              <span
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: colorForIndex(idx) }}
              />
              <Input
                value={col.label}
                onChange={(e) => updateLabel(idx, e.target.value)}
                className="h-8 text-13"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                aria-label="Move column up"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => move(idx, 1)}
                disabled={idx === draft.length - 1}
                aria-label="Move column down"
              >
                <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => removeColumn(idx)}
                disabled={draft.length <= 1}
                aria-label="Delete column"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={addColumn}
        >
          <Plus className="mr-2 h-4 w-4" strokeWidth={1.5} />
          Add column
        </Button>

        {orphanCount > 0 && (
          <p className="mt-3 rounded-sb-sm border border-progress/40 bg-progress-soft px-3 py-2 text-13 text-text">
            {orphanCount} task{orphanCount === 1 ? "" : "s"} will move to{" "}
            <strong>{draft[0]?.label || "the first column"}</strong> on save.
          </p>
        )}

        <DialogFooter className="mt-4 gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={save.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending || draft.length === 0}
          >
            {save.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
