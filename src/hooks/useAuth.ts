import { useEffect } from "react"
import { useAuthStore } from "@/store/authStore"

export function useAuth() {
  return useAuthStore((s) => ({
    status: s.status,
    user: s.user,
    accessToken: s.accessToken,
    error: s.error,
    signIn: s.signIn,
    signOut: s.signOut,
  }))
}

// Runs once on app mount. If we have a persisted token that's still valid,
// nothing to do — the rehydrate handler already set status to "authed".
// If we have a user but no valid token, try a silent refresh through GIS.
export function useAuthBootstrap() {
  useEffect(() => {
    const { user, accessToken, tokenExpiresAt, status, signInSilent } =
      useAuthStore.getState()
    const stillValid =
      accessToken &&
      tokenExpiresAt &&
      tokenExpiresAt - Date.now() > 60_000
    if (stillValid) return
    if (user && status === "idle") {
      void signInSilent()
    }
  }, [])
}
