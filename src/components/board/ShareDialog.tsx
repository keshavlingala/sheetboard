import { Check, Copy, ExternalLink, Users } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface ShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sheetId: string
  title: string
}

export function ShareDialog({
  open,
  onOpenChange,
  sheetId,
  title,
}: ShareDialogProps) {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) setCopied(false)
  }, [open])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 border-sb-border bg-surface p-0 shadow-elev-3 sm:max-w-[460px] sm:rounded-sb-lg">
        <DialogHeader className="space-y-1.5 border-b border-sb-border px-6 pb-4 pt-6">
          <DialogTitle className="text-16 font-medium text-text">
            Share “{title}”
          </DialogTitle>
          <DialogDescription className="text-13 text-text-2">
            Sharing happens in Google Drive — SheetBoard never controls who can
            see your data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 pb-6 pt-5">
          <div className="space-y-2">
            <Button asChild className="w-full">
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" strokeWidth={1.5} />
                Open in Google Sheets to share
              </a>
            </Button>
            <p className="text-13 text-text-3">
              Use the{" "}
              <span className="font-medium text-text-2">Share</span> button in
              the top-right of Google Sheets to add people.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-12 font-medium text-text-3">Link</span>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={url}
                aria-label="Spreadsheet link"
                onFocus={(e) => e.currentTarget.select()}
                className="h-9 min-w-0 flex-1 rounded-sb-md border border-sb-border bg-surface-2 px-3 text-13 text-text-2 outline-none focus:border-brand"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check
                    className="mr-1.5 h-4 w-4 text-done"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Copy className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-sb-md border border-progress/40 bg-progress-soft p-3 text-13 text-text-2">
            <Users
              className="mt-0.5 h-4 w-4 shrink-0 text-progress"
              strokeWidth={1.5}
            />
            <span>
              SheetBoard is built for one editor at a time. If two people edit
              the same card at once, the last save wins.
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
