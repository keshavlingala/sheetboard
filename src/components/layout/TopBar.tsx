import { LayoutGrid } from "lucide-react"
import { Link } from "react-router-dom"
import type { ReactNode } from "react"
import { UserMenu } from "@/components/auth/UserMenu"
import { SyncIndicator } from "@/components/layout/SyncIndicator"
import { ThemeToggle } from "@/components/layout/ThemeToggle"

interface TopBarProps {
  center?: ReactNode
  right?: ReactNode
}

export function TopBar({ center, right }: TopBarProps) {
  return (
    <header
      className="sticky top-0 z-30 flex h-[52px] items-center gap-3 border-b border-sb-border bg-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/80"
      style={{ minWidth: 0 }}
    >
      <Link
        to="/boards"
        className="flex items-center gap-2 text-text hover:opacity-90 sb-anim"
      >
        <span
          aria-hidden
          className="grid h-7 w-7 place-items-center rounded-sb-md bg-brand text-brand-fg"
        >
          <LayoutGrid className="h-4 w-4" strokeWidth={1.5} />
        </span>
        <span className="text-14 font-medium tracking-tight">SheetBoard</span>
      </Link>

      <div className="flex min-w-0 flex-1 items-center justify-center">
        {center}
      </div>

      <div className="flex items-center gap-1">
        {right}
        <SyncIndicator />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
