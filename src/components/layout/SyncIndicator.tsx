import { useIsMutating, useQueryClient } from "@tanstack/react-query"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useSyncStore } from "@/store/syncStore"

function agoLabel(at: number | null): string {
  if (at == null) return "not yet"
  const secs = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (secs < 5) return "just now"
  if (secs < 60) return `${secs}s ago`
  const mins = Math.round(secs / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  return `${hrs}h ago`
}

export function SyncIndicator() {
  const qc = useQueryClient()
  const mutating = useIsMutating()
  const savedCount = useSyncStore((s) => s.savedCount)
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt)
  const lastError = useSyncStore((s) => s.lastError)
  const clearError = useSyncStore((s) => s.clearError)

  const state: "saving" | "error" | "idle" =
    mutating > 0 ? "saving" : lastError ? "error" : "idle"

  const dotClass = cn(
    "block h-2 w-2 rounded-full",
    state === "saving" && "animate-pulse bg-progress",
    state === "error" && "bg-destructive",
    state === "idle" && "bg-done"
  )

  const tip =
    state === "saving"
      ? "Saving…"
      : state === "error"
        ? "Couldn't reach Google Sheets — click to retry"
        : savedCount === 0
          ? "All changes saved"
          : `${savedCount} change${savedCount === 1 ? "" : "s"} saved · last sync ${agoLabel(lastSyncAt)}`

  function handleRetry() {
    clearError()
    qc.invalidateQueries({ queryKey: ["board"] })
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {state === "error" ? (
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Sync failed — click to retry"
            className="grid h-8 w-8 place-items-center rounded-sb-md text-text hover:bg-surface-2 sb-anim"
          >
            <span className={dotClass} />
          </button>
        ) : (
          <span
            role="status"
            aria-label={tip}
            className="grid h-8 w-8 place-items-center"
          >
            <span className={dotClass} />
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  )
}
