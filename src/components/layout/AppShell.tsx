import { lazy, Suspense } from "react"
import { Outlet } from "react-router-dom"
import { TopBar } from "@/components/layout/TopBar"
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts"

const ShortcutsDialog = lazy(() =>
  import("@/components/ShortcutsDialog").then((m) => ({
    default: m.ShortcutsDialog,
  }))
)

export function AppShell() {
  useKeyboardShortcuts()
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <TopBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Suspense fallback={null}>
        <ShortcutsDialog />
      </Suspense>
    </div>
  )
}
