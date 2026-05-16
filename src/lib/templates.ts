import type { BoardColumn, BoardTemplate } from "@/types/board"

export const TEMPLATES: Record<BoardTemplate, BoardColumn[]> = {
  kanban: [
    { id: "backlog", label: "Backlog" },
    { id: "progress", label: "In progress" },
    { id: "done", label: "Completed" },
  ],
  retro: [
    { id: "thumbs_up", label: "Thumbs Up" },
    { id: "thumbs_down", label: "Thumbs Down" },
    { id: "ideas", label: "Ideas" },
    { id: "recognition", label: "Recognition" },
  ],
  sprint: [
    { id: "todo", label: "To Do" },
    { id: "doing", label: "Doing" },
    { id: "review", label: "Review" },
    { id: "done", label: "Done" },
  ],
  custom: [
    { id: "col_1", label: "Column 1" },
  ],
}

export const TEMPLATE_LABELS: Record<BoardTemplate, string> = {
  kanban: "Kanban",
  retro: "Retro",
  sprint: "Sprint",
  custom: "Blank / Custom",
}

export const TEMPLATE_DESCRIPTIONS: Record<BoardTemplate, string> = {
  kanban: "Backlog · In progress · Completed",
  retro: "Thumbs Up · Thumbs Down · Ideas · Recognition",
  sprint: "To Do · Doing · Review · Done",
  custom: "Start blank, add columns yourself",
}

// Auto-assigned palette — column index modulo length.
export const COLUMN_PALETTE = [
  "var(--sb-sem-backlog)",
  "var(--sb-sem-progress)",
  "var(--sb-sem-done)",
  "var(--sb-sem-c4)",
  "var(--sb-sem-c5)",
  "var(--sb-sem-c6)",
]

export function colorForIndex(i: number): string {
  return COLUMN_PALETTE[i % COLUMN_PALETTE.length]
}

export function newColumnId(): string {
  return `col_${Math.random().toString(36).slice(2, 8)}`
}

export function slugifyLabel(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
  return slug || newColumnId()
}
