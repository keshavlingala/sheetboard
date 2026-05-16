import { formatDistanceToNow } from "date-fns"
import { ExternalLink, MoreHorizontal, Share2, Trash2 } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BoardEntry } from "@/types/board"

const ShareDialog = lazy(() =>
  import("@/components/board/ShareDialog").then((m) => ({
    default: m.ShareDialog,
  }))
)

interface BoardCardProps {
  board: BoardEntry
  onRemove: (sheetId: string) => void
}

export function BoardCard({ board, onRemove }: BoardCardProps) {
  const opened = (() => {
    try {
      return formatDistanceToNow(new Date(board.lastOpened), {
        addSuffix: true,
      })
    } catch {
      return "—"
    }
  })()

  return (
    <div className="group relative flex h-32 flex-col justify-between rounded-sb-md border border-sb-border bg-surface p-4 shadow-elev-1 sb-anim hover:-translate-y-0.5 hover:shadow-elev-2">
      <Link
        to={`/board/${board.sheetId}`}
        className="absolute inset-0 rounded-sb-md focus-visible:ring-2 focus-visible:ring-brand-ring"
        aria-label={`Open ${board.title}`}
      />
      <div className="relative pointer-events-none">
        <p className="line-clamp-2 text-14 font-medium">{board.title}</p>
      </div>
      <div className="relative flex items-end justify-between">
        <span className="pointer-events-none text-13 text-text-3">
          Opened {opened}
        </span>
        <BoardCardMenu board={board} onRemove={onRemove} />
      </div>
    </div>
  )
}

function BoardCardMenu({
  board,
  onRemove,
}: {
  board: BoardEntry
  onRemove: (sheetId: string) => void
}) {
  const [shareOpen, setShareOpen] = useState(false)

  return (
    <div className="relative z-10 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label="Board actions"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onClick={(e) => e.stopPropagation()}
        >
          <DropdownMenuItem onSelect={() => setShareOpen(true)}>
            <Share2 className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Share
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a
              href={`https://docs.google.com/spreadsheets/d/${board.sheetId}/edit`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="mr-2 h-4 w-4" strokeWidth={1.5} />
              Open in Google Sheets
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => onRemove(board.sheetId)}
          >
            <Trash2 className="mr-2 h-4 w-4" strokeWidth={1.5} />
            Remove from your boards
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Suspense fallback={null}>
        <ShareDialog
          sheetId={board.sheetId}
          title={board.title}
          open={shareOpen}
          onOpenChange={setShareOpen}
        />
      </Suspense>
    </div>
  )
}
