import { FolderOpen, Loader2 } from "lucide-react"
import { useState } from "react"
import { useGooglePicker, type PickerResult } from "@/hooks/useGooglePicker"

interface PickExistingSheetProps {
  onPicked: (result: PickerResult) => void
  onError?: (message: string) => void
}

export function PickExistingSheet({
  onPicked,
  onError,
}: PickExistingSheetProps) {
  const { openPicker, isAvailable } = useGooglePicker()
  const [opening, setOpening] = useState(false)

  async function handleClick() {
    if (opening) return
    setOpening(true)
    try {
      const result = await openPicker()
      if (result) onPicked(result)
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "Could not open Google Picker")
    } finally {
      setOpening(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!isAvailable || opening}
      className="flex h-32 flex-col items-center justify-center gap-2 rounded-sb-md border border-dashed border-sb-border text-text-2 sb-anim hover:border-brand hover:bg-brand-soft hover:text-brand focus-visible:border-brand focus-visible:bg-brand-soft focus-visible:text-brand disabled:cursor-not-allowed disabled:opacity-60"
      title={
        isAvailable
          ? "Open an existing spreadsheet from your Google Drive"
          : "Add VITE_GOOGLE_API_KEY to enable"
      }
    >
      {opening ? (
        <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
      ) : (
        <FolderOpen className="h-5 w-5" strokeWidth={1.5} />
      )}
      <span className="text-14 font-medium">
        {opening ? "Opening picker…" : "Open existing"}
      </span>
    </button>
  )
}
