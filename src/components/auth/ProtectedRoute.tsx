import { Navigate, Outlet, useLocation } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { useAuthStore } from "@/store/authStore"

export function ProtectedRoute() {
  const status = useAuthStore((s) => s.status)
  const accessToken = useAuthStore((s) => s.accessToken)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  // First load: a persisted user means we're attempting silent refresh.
  // Keep the shell out of the way until we know whether it succeeded.
  if (status === "loading" || (status === "idle" && user && !accessToken)) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg text-text-2">
        <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
      </div>
    )
  }

  if (!accessToken) {
    return <Navigate to="/signin" replace state={{ from: location }} />
  }

  return <Outlet />
}
