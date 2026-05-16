// Column IDs are dynamic per-board (defined in the sheet's _meta tab).
// Kept as a plain string in the task model — the source of truth for valid
// IDs is BoardData.columns in lib/sheets.ts.
export type ColumnId = string

// Legacy defaults — used only as a fallback for boards on schema_version 1
// that don't yet declare their columns in _meta. New boards write columns
// explicitly via templates (see lib/templates.ts).
export const COLUMN_IDS = ["backlog", "progress", "done"] as const
export const COLUMN_LABELS: Record<string, string> = {
  backlog: "Backlog",
  progress: "In progress",
  done: "Completed",
}

export interface Task {
  id: string
  title: string
  column: ColumnId
  order: number
  starred: boolean
  description: string
  createdAt: string
  updatedAt: string
  updatedBy: string
}

// TaskRow tracks the 1-indexed sheet row so mutations can target it directly.
// _row is -1 for optimistic rows that haven't landed in the sheet yet.
export interface TaskRow extends Task {
  _row: number
}
