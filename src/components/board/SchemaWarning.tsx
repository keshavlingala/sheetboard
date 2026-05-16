import { useMutation, useQueryClient } from "@tanstack/react-query"
import { AlertTriangle, Check, Loader2, Wrench } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { boardQueryKey } from "@/hooks/useBoard"
import { repairBoardSchema } from "@/lib/sheets"

interface SchemaWarningProps {
  sheetId: string
  warnings: string[]
}

export function SchemaWarning({ sheetId, warnings }: SchemaWarningProps) {
  const qc = useQueryClient()
  const [repaired, setRepaired] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const repair = useMutation({
    mutationFn: () => repairBoardSchema(sheetId),
    onSuccess: () => {
      toast.success("Sheet schema repaired")
      // Show a brief confirmation, then refetch — which flips schemaOk and
      // unmounts this banner.
      setRepaired(true)
      timer.current = setTimeout(() => {
        qc.invalidateQueries({ queryKey: boardQueryKey(sheetId) })
      }, 3000)
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Repair failed")
    },
  })

  if (repaired) {
    return (
      <div className="mb-4 flex items-center gap-2 rounded-sb-md border border-done/40 bg-done-soft p-3 text-13 text-text-2">
        <Check className="h-4 w-4 shrink-0 text-done" strokeWidth={1.5} />
        <span>Sheet repaired — reloading…</span>
      </div>
    )
  }

  return (
    <div className="mb-4 rounded-sb-md border border-progress/40 bg-progress-soft p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-progress"
          strokeWidth={1.5}
        />
        <div className="flex-1 space-y-2">
          <div>
            <p className="text-14 font-medium text-text">
              This sheet's schema doesn't match SheetBoard
            </p>
            <p className="mt-0.5 text-13 text-text-2">
              Repair will add missing tabs and rewrite headers without touching
              your existing task rows.
            </p>
          </div>
          <ul className="list-disc space-y-0.5 pl-4 text-13 text-text-2">
            {warnings.slice(0, 4).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {warnings.length > 4 && (
              <li className="text-text-3">
                …and {warnings.length - 4} more
              </li>
            )}
          </ul>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={repair.isPending}
            onClick={() => repair.mutate()}
          >
            {repair.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Wrench className="mr-2 h-4 w-4" strokeWidth={1.5} />
            )}
            {repair.isPending ? "Repairing…" : "Repair sheet"}
          </Button>
        </div>
      </div>
    </div>
  )
}
