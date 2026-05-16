import { z } from "zod"

export const TASK_HEADERS = [
  "id",
  "title",
  "column",
  "order",
  "starred",
  "description",
  "created_at",
  "updated_at",
  "updated_by",
] as const

const truthyStrings = new Set(["TRUE", "true", "1", "yes", "y"])
const falsyStrings = new Set(["FALSE", "false", "0", "no", "n", ""])

const StarredSchema = z
  .union([z.boolean(), z.string(), z.number()])
  .transform((v, ctx) => {
    if (typeof v === "boolean") return v
    if (typeof v === "number") return v !== 0
    if (truthyStrings.has(v)) return true
    if (falsyStrings.has(v)) return false
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Invalid starred value: ${JSON.stringify(v)}`,
    })
    return z.NEVER
  })

const OrderSchema = z.coerce.number().finite()

export const TaskRowSchema = z.object({
  id: z.string().min(1, "id is required"),
  title: z.string(),
  column: z.string().min(1, "column is required"),
  order: OrderSchema,
  starred: StarredSchema,
  description: z.string().default(""),
  createdAt: z.string().default(""),
  updatedAt: z.string().default(""),
  updatedBy: z.string().default(""),
})

export type ParsedTask = z.infer<typeof TaskRowSchema>
