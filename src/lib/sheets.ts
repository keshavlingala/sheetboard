import { TASK_HEADERS, TaskRowSchema } from "@/lib/schema"
import { TEMPLATES } from "@/lib/templates"
import { useAuthStore } from "@/store/authStore"
import type { BoardColumn, BoardTemplate } from "@/types/board"
import type { Task, TaskRow } from "@/types/task"

export { TASK_HEADERS }

const DEFAULT_COLUMNS: BoardColumn[] = TEMPLATES.kanban
const SCHEMA_VERSION = "2"

const SHEETS_BASE = "https://sheets.googleapis.com/v4/spreadsheets"

export class SheetsApiError extends Error {
  readonly status: number
  readonly body?: unknown

  constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.name = "SheetsApiError"
    this.status = status
    this.body = body
  }
}

async function authedFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = await useAuthStore.getState().ensureFreshToken()
  const headers = new Headers(init.headers)
  headers.set("Authorization", `Bearer ${token}`)
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  let res = await fetch(url, { ...init, headers })
  if (res.status === 401) {
    await useAuthStore.getState().signInSilent()
    const fresh = useAuthStore.getState().accessToken
    if (!fresh) {
      throw new SheetsApiError(401, "Authentication failed — please sign in again")
    }
    headers.set("Authorization", `Bearer ${fresh}`)
    res = await fetch(url, { ...init, headers })
  }
  return res
}

async function readJsonOrThrow<T>(res: Response, context: string): Promise<T> {
  if (res.ok) {
    return (await res.json()) as T
  }
  let body: unknown
  try {
    body = await res.json()
  } catch {
    body = await res.text().catch(() => undefined)
  }
  const message =
    body && typeof body === "object" && "error" in body
      ? (body as { error?: { message?: string } }).error?.message ?? context
      : context
  throw new SheetsApiError(res.status, `${context}: ${message}`, body)
}

// --- Board / metadata ---

interface SpreadsheetInfo {
  title: string
  sheets: Array<{ title: string; sheetId: number }>
}

async function fetchSpreadsheet(sheetId: string): Promise<SpreadsheetInfo> {
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      sheetId
    )}?fields=properties.title,sheets(properties(title,sheetId))`
  )
  const data = await readJsonOrThrow<{
    properties: { title: string }
    sheets: Array<{ properties: { title: string; sheetId: number } }>
  }>(res, "Could not read spreadsheet")
  return {
    title: data.properties.title,
    sheets: data.sheets.map((s) => ({
      title: s.properties.title,
      sheetId: s.properties.sheetId,
    })),
  }
}

async function fetchTaskValues(
  sheetId: string
): Promise<unknown[][] | null> {
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      sheetId
    )}/values/tasks!A1:I?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`
  )
  if (res.status === 400) {
    // Most likely the "tasks" tab doesn't exist.
    return null
  }
  const data = await readJsonOrThrow<{ values?: unknown[][] }>(
    res,
    "Could not read tasks tab"
  )
  return data.values ?? []
}

async function fetchMetaValues(
  sheetId: string
): Promise<unknown[][] | null> {
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      sheetId
    )}/values/_meta!A1:B?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`
  )
  if (res.status === 400) return null
  const data = await readJsonOrThrow<{ values?: unknown[][] }>(
    res,
    "Could not read _meta tab"
  )
  return data.values ?? []
}

function metaToRecord(rows: unknown[][] | null): Record<string, string> {
  const map: Record<string, string> = {}
  if (!rows) return map
  for (const row of rows) {
    const k = String(row?.[0] ?? "").trim()
    if (!k) continue
    map[k] = String(row?.[1] ?? "")
  }
  return map
}

function parseColumnsCell(raw: string): BoardColumn[] | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const cleaned: BoardColumn[] = []
    const seen = new Set<string>()
    for (const c of parsed) {
      if (!c || typeof c !== "object") continue
      const id = String((c as { id?: unknown }).id ?? "").trim()
      const label = String((c as { label?: unknown }).label ?? "").trim()
      if (!id || seen.has(id)) continue
      seen.add(id)
      cleaned.push({ id, label: label || id })
    }
    return cleaned.length ? cleaned : null
  } catch {
    return null
  }
}

export interface BoardData {
  sheetId: string
  title: string
  tasksTabId: number | null
  metaTabPresent: boolean
  schemaOk: boolean
  tasks: TaskRow[]
  warnings: string[]
  columns: BoardColumn[]
  schemaVersion: string
}

export async function fetchBoard(sheetId: string): Promise<BoardData> {
  const [info, values, metaValues] = await Promise.all([
    fetchSpreadsheet(sheetId),
    fetchTaskValues(sheetId),
    fetchMetaValues(sheetId).catch(() => null),
  ])

  const tasksTab = info.sheets.find((s) => s.title === "tasks")
  const metaTab = info.sheets.find((s) => s.title === "_meta")
  const warnings: string[] = []
  if (!tasksTab) warnings.push('Missing "tasks" tab')
  if (!metaTab) warnings.push('Missing "_meta" tab')

  const meta = metaToRecord(metaValues)
  const schemaVersion = (meta["schema_version"] || "1").trim()
  const parsedColumns = parseColumnsCell(meta["columns"] || "")
  const columns: BoardColumn[] = parsedColumns ?? DEFAULT_COLUMNS
  const firstColumn = columns[0]?.id ?? "backlog"

  let headerOk = true
  if (values && values.length > 0) {
    const header = values[0]
    for (let i = 0; i < TASK_HEADERS.length; i++) {
      const got = header?.[i]
      if (got !== TASK_HEADERS[i]) {
        warnings.push(
          `Column ${i + 1} header should be "${TASK_HEADERS[i]}", got "${String(
            got ?? ""
          )}"`
        )
        headerOk = false
      }
    }
  } else if (tasksTab) {
    warnings.push('"tasks" tab is empty (missing headers)')
    headerOk = false
  }

  const tasks: TaskRow[] = []
  const schemaOk = warnings.length === 0
  if (schemaOk && values && headerOk) {
    const dataRows = values.slice(1)
    const knownIds = new Set(columns.map((c) => c.id))
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i] ?? []
      const allEmpty = row.every((c) => c === "" || c == null)
      if (allEmpty) continue
      const rawColumn = String(row[2] ?? firstColumn)
      // Reassign tasks pointing at deleted columns to the first column on read.
      const safeColumn = knownIds.has(rawColumn) ? rawColumn : firstColumn
      const parsed = TaskRowSchema.safeParse({
        id: String(row[0] ?? ""),
        title: String(row[1] ?? ""),
        column: safeColumn,
        order: row[3] ?? 0,
        starred: row[4] ?? false,
        description: String(row[5] ?? ""),
        createdAt: String(row[6] ?? ""),
        updatedAt: String(row[7] ?? ""),
        updatedBy: String(row[8] ?? ""),
      })
      if (parsed.success) {
        tasks.push({ ...parsed.data, _row: i + 2 })
      } else {
        warnings.push(`Row ${i + 2} skipped: ${parsed.error.issues[0]?.message}`)
      }
    }
  }

  return {
    sheetId,
    title: info.title,
    tasksTabId: tasksTab?.sheetId ?? null,
    metaTabPresent: Boolean(metaTab),
    schemaOk,
    tasks,
    warnings,
    columns,
    schemaVersion,
  }
}

// --- Task mutations ---

function serializeTask(task: Task): unknown[] {
  return [
    task.id,
    task.title,
    task.column,
    task.order,
    task.starred ? "TRUE" : "FALSE",
    task.description,
    task.createdAt,
    task.updatedAt,
    task.updatedBy,
  ]
}

export async function appendTask(
  sheetId: string,
  task: Task
): Promise<TaskRow> {
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      sheetId
    )}/values/tasks!A:I:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      body: JSON.stringify({ values: [serializeTask(task)] }),
    }
  )
  const data = await readJsonOrThrow<{
    updates: { updatedRange: string }
  }>(res, "Could not add task")
  const rowMatch = data.updates.updatedRange.match(/!A(\d+):/)
  return { ...task, _row: rowMatch ? Number(rowMatch[1]) : -1 }
}

export async function updateTaskRow(
  sheetId: string,
  row: number,
  task: Task
): Promise<void> {
  if (row < 2) throw new Error(`Invalid sheet row: ${row}`)
  const range = `tasks!A${row}:I${row}`
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      sheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    {
      method: "PUT",
      body: JSON.stringify({
        range,
        majorDimension: "ROWS",
        values: [serializeTask(task)],
      }),
    }
  )
  await readJsonOrThrow(res, "Could not update task")
}

export async function deleteTaskRow(
  sheetId: string,
  row: number,
  tasksTabId: number
): Promise<void> {
  if (row < 2) throw new Error(`Invalid sheet row: ${row}`)
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(sheetId)}:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: tasksTabId,
                dimension: "ROWS",
                startIndex: row - 1,
                endIndex: row,
              },
            },
          },
        ],
      }),
    }
  )
  await readJsonOrThrow(res, "Could not delete task")
}

// --- Board creation + repair ---

interface CreateBoardResult {
  sheetId: string
  title: string
  columns: BoardColumn[]
}

export async function createBoard(
  title: string,
  template: BoardTemplate = "kanban"
): Promise<CreateBoardResult> {
  const trimmed = title.trim() || "Untitled board"
  const now = new Date().toISOString()
  const columns = TEMPLATES[template] ?? DEFAULT_COLUMNS

  const createRes = await authedFetch(SHEETS_BASE, {
    method: "POST",
    body: JSON.stringify({
      properties: { title: trimmed },
      sheets: [
        { properties: { title: "tasks", sheetId: 0 } },
        { properties: { title: "_meta", sheetId: 1 } },
      ],
    }),
  })
  const created = await readJsonOrThrow<{
    spreadsheetId: string
    properties: { title: string }
  }>(createRes, "Could not create spreadsheet")

  const valuesRes = await authedFetch(
    `${SHEETS_BASE}/${created.spreadsheetId}/values:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({
        valueInputOption: "RAW",
        data: [
          { range: "tasks!A1", values: [Array.from(TASK_HEADERS)] },
          {
            range: "_meta!A1",
            values: [
              ["schema_version", SCHEMA_VERSION],
              ["board_title", trimmed],
              ["created_at", now],
              ["template", template],
              ["columns", JSON.stringify(columns)],
            ],
          },
        ],
      }),
    }
  )
  await readJsonOrThrow(valuesRes, "Could not write sheet headers")

  return {
    sheetId: created.spreadsheetId,
    title: created.properties.title,
    columns,
  }
}

export async function updateBoardColumns(
  sheetId: string,
  columns: BoardColumn[]
): Promise<void> {
  // _meta!B5 is the columns cell (rows: schema_version, board_title, created_at, template, columns).
  // Also write the schema_version key in case the board predates v2.
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(sheetId)}/values:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({
        valueInputOption: "RAW",
        data: [
          { range: "_meta!A1", values: [["schema_version", SCHEMA_VERSION]] },
          {
            range: "_meta!A5",
            values: [["columns", JSON.stringify(columns)]],
          },
        ],
      }),
    }
  )
  await readJsonOrThrow(res, "Could not update columns")
}

export async function reassignTaskColumn(
  sheetId: string,
  rows: number[],
  newColumnId: string
): Promise<void> {
  if (rows.length === 0) return
  const data = rows.map((row) => ({
    range: `tasks!C${row}:C${row}`,
    values: [[newColumnId]],
  }))
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(sheetId)}/values:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({ valueInputOption: "RAW", data }),
    }
  )
  await readJsonOrThrow(res, "Could not reassign tasks to new column")
}

// One atomic values:batchUpdate that rewrites order (column D) for many rows
// and, optionally, the column id (column C) for rows that also moved. Used by
// the drag rebalance path when sparse-integer gaps get too tight.
export async function batchWriteOrders(
  sheetId: string,
  entries: Array<{ row: number; order: number; column?: string }>
): Promise<void> {
  const writable = entries.filter((e) => e.row >= 2)
  if (writable.length === 0) return
  const data: Array<{ range: string; values: unknown[][] }> = []
  for (const e of writable) {
    data.push({ range: `tasks!D${e.row}`, values: [[e.order]] })
    if (e.column != null) {
      data.push({ range: `tasks!C${e.row}`, values: [[e.column]] })
    }
  }
  const res = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(sheetId)}/values:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({ valueInputOption: "USER_ENTERED", data }),
    }
  )
  await readJsonOrThrow(res, "Could not rebalance column order")
}

export async function repairBoardSchema(sheetId: string): Promise<void> {
  const info = await fetchSpreadsheet(sheetId)
  const requests: unknown[] = []
  if (!info.sheets.some((s) => s.title === "tasks")) {
    requests.push({ addSheet: { properties: { title: "tasks" } } })
  }
  if (!info.sheets.some((s) => s.title === "_meta")) {
    requests.push({ addSheet: { properties: { title: "_meta" } } })
  }
  if (requests.length > 0) {
    const res = await authedFetch(
      `${SHEETS_BASE}/${encodeURIComponent(sheetId)}:batchUpdate`,
      {
        method: "POST",
        body: JSON.stringify({ requests }),
      }
    )
    await readJsonOrThrow(res, "Could not add missing tabs")
  }

  // Preserve any existing columns + template from _meta if they are present.
  const existingMeta = await fetchMetaValues(sheetId).catch(() => null)
  const meta = metaToRecord(existingMeta)
  const columns = parseColumnsCell(meta["columns"] || "") ?? DEFAULT_COLUMNS
  const template = (meta["template"] as BoardTemplate) || "kanban"

  const now = new Date().toISOString()
  const valuesRes = await authedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(sheetId)}/values:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({
        valueInputOption: "RAW",
        data: [
          { range: "tasks!A1", values: [Array.from(TASK_HEADERS)] },
          {
            range: "_meta!A1",
            values: [
              ["schema_version", SCHEMA_VERSION],
              ["board_title", info.title],
              ["repaired_at", now],
              ["template", template],
              ["columns", JSON.stringify(columns)],
            ],
          },
        ],
      }),
    }
  )
  await readJsonOrThrow(valuesRes, "Could not rewrite headers")
}

export async function getBoardMeta(
  sheetId: string
): Promise<{ title: string }> {
  const info = await fetchSpreadsheet(sheetId)
  return { title: info.title }
}
