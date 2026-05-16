export interface BoardColumn {
  id: string
  label: string
}

export type BoardTemplate = "kanban" | "retro" | "sprint" | "custom"

export interface BoardEntry {
  sheetId: string
  title: string
  createdAt: string
  lastOpened: string
  columns?: BoardColumn[]
}
