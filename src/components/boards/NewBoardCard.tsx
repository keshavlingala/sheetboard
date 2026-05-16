import { Plus } from "lucide-react"

interface NewBoardCardProps {
  onClick: () => void
}

export function NewBoardCard({ onClick }: NewBoardCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-32 flex-col items-center justify-center gap-2 rounded-sb-md border border-dashed border-sb-border text-text-2 sb-anim hover:border-brand hover:bg-brand-soft hover:text-brand focus-visible:border-brand focus-visible:bg-brand-soft focus-visible:text-brand"
    >
      <Plus className="h-5 w-5" strokeWidth={1.5} />
      <span className="text-14 font-medium">New board</span>
    </button>
  )
}
