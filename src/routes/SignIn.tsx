import { AlertTriangle, LayoutGrid, Loader2 } from "lucide-react"
import { Navigate } from "react-router-dom"
import { SignInButton } from "@/components/auth/SignInButton"
import { useAuthStore } from "@/store/authStore"

const HAS_CLIENT_ID = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

export default function SignIn() {
  const status = useAuthStore((s) => s.status)
  const accessToken = useAuthStore((s) => s.accessToken)
  const user = useAuthStore((s) => s.user)
  const error = useAuthStore((s) => s.error)

  if (accessToken) return <Navigate to="/boards" replace />

  // Returning user — silent refresh in progress. Keep the sign-in card hidden.
  if (user && status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-bg text-text-2">
        <div className="flex items-center gap-2 text-13">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Signing you back in…
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-6 text-text">
      <div className="w-full max-w-md rounded-sb-lg border border-sb-border bg-surface p-8 shadow-elev-2">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-sb-md bg-brand text-brand-fg"
          >
            <LayoutGrid className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-22 font-medium tracking-tight">SheetBoard</h1>
            <p className="text-13 text-text-2">
              Kanban backed by your own Google Sheet.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {!HAS_CLIENT_ID ? (
            <MissingClientNotice />
          ) : (
            <>
              <SignInButton />
              {status === "error" && error && (
                <p className="text-13 text-destructive" role="alert">
                  {error}
                </p>
              )}
              <p className="text-13 text-text-3">
                We'll request access only to spreadsheets you create or open
                through this app.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MissingClientNotice() {
  return (
    <div className="flex gap-2 rounded-sb border border-sb-border bg-progress-soft p-3 text-13">
      <AlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0 text-progress"
        strokeWidth={1.5}
      />
      <div className="space-y-1">
        <p className="font-medium text-text">Missing Google OAuth client ID.</p>
        <p className="text-text-2">
          Create <code className="rounded-sb-sm bg-surface-2 px-1">sheetboard/.env.local</code> with{" "}
          <code className="rounded-sb-sm bg-surface-2 px-1">VITE_GOOGLE_CLIENT_ID</code> and restart the dev server.
        </p>
      </div>
    </div>
  )
}
