import { Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createBoard } from "@/lib/sheets"
import {
  TEMPLATE_DESCRIPTIONS,
  TEMPLATE_LABELS,
  TEMPLATES,
} from "@/lib/templates"
import type { BoardColumn, BoardTemplate } from "@/types/board"

interface NewBoardDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (board: {
    sheetId: string
    title: string
    columns: BoardColumn[]
  }) => void
}

const TEMPLATE_ORDER: BoardTemplate[] = ["kanban", "retro", "sprint", "custom"]

export function NewBoardDialog({
  open,
  onOpenChange,
  onCreated,
}: NewBoardDialogProps) {
  const [title, setTitle] = useState("")
  const [template, setTemplate] = useState<BoardTemplate>("kanban")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setTitle("")
      setTemplate("kanban")
      setSubmitting(false)
      setError(null)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const board = await createBoard(title, template)
      onCreated(board)
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create board")
      setSubmitting(false)
    }
  }

  const previewColumns = TEMPLATES[template]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-16 font-medium">
              Create a new board
            </DialogTitle>
            <DialogDescription className="text-13 text-text-2">
              We'll create a new Google Sheet in your Drive with the SheetBoard
              schema.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="board-title" className="text-13">
                Board name
              </Label>
              <Input
                id="board-title"
                autoFocus
                placeholder="e.g. Q3 roadmap"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="board-template" className="text-13">
                Template
              </Label>
              <Select
                value={template}
                onValueChange={(v) => setTemplate(v as BoardTemplate)}
                disabled={submitting}
              >
                <SelectTrigger id="board-template" className="h-9 text-13">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEMPLATE_ORDER.map((key) => (
                    <SelectItem key={key} value={key}>
                      {TEMPLATE_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-13 text-text-3">
                {TEMPLATE_DESCRIPTIONS[template]}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {previewColumns.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-sb-sm border border-sb-border bg-surface-2 px-2 py-0.5 text-13 text-text-2"
                  >
                    {c.label}
                  </span>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-13 text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="mt-6 gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {submitting ? "Creating…" : "Create board"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
