import { Loader2 } from "lucide-react"
import { lazy, Suspense } from "react"
import { Navigate, Route, Routes, useParams } from "react-router-dom"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { AppShell } from "@/components/layout/AppShell"
import { useAuthBootstrap } from "@/hooks/useAuth"
import BoardsHome from "@/routes/BoardsHome"
import NotFound from "@/routes/NotFound"
import SignIn from "@/routes/SignIn"

// BoardView pulls in dnd-kit + Radix Sheet/Dialog — the largest route.
const BoardView = lazy(() => import("@/routes/BoardView"))

// Mirror the Google Sheets URL shape so a sheet link becomes an app link with
// only the host swapped (the /edit?gid=…#… tail is matched and discarded).
function SheetRedirect() {
  const { id = "" } = useParams<{ id: string }>()
  return <Navigate to={id ? `/board/${id}` : "/boards"} replace />
}

function RouteFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-text-2">
      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
    </div>
  )
}

function App() {
  useAuthBootstrap()

  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/spreadsheets/d/:id/*" element={<SheetRedirect />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/boards" replace />} />
          <Route path="/boards" element={<BoardsHome />} />
          <Route
            path="/board/:id"
            element={
              <Suspense fallback={<RouteFallback />}>
                <BoardView />
              </Suspense>
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
