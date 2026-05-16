import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import * as gsi from "@/lib/gsi"

export type AuthStatus = "idle" | "loading" | "authed" | "error"

interface AuthState {
  status: AuthStatus
  accessToken: string | null
  tokenExpiresAt: number | null
  user: gsi.UserInfo | null
  error: string | null

  signIn: () => Promise<void>
  signInSilent: () => Promise<boolean>
  signOut: () => Promise<void>
  ensureFreshToken: () => Promise<string>
}

// We persist the access token alongside the user profile. Access tokens are
// short-lived (~1 hour), so the security tradeoff is small for a personal-use
// app, and the UX win is large: a page refresh inside the token window stays
// signed in without re-prompting Google (which is often unreliable due to
// browser cookie policy on accounts.google.com).
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      status: "idle",
      accessToken: null,
      tokenExpiresAt: null,
      user: null,
      error: null,

      async signIn() {
        set({ status: "loading", error: null })
        try {
          const resp = await gsi.requestToken()
          const user = await gsi.fetchUserInfo(resp.access_token)
          set({
            status: "authed",
            accessToken: resp.access_token,
            tokenExpiresAt: Date.now() + resp.expires_in * 1000,
            user,
            error: null,
          })
        } catch (e) {
          const message = e instanceof Error ? e.message : "Sign in failed"
          set({ status: "error", error: message })
          throw e
        }
      },

      async signInSilent() {
        if (get().status === "loading") return false
        set({ status: "loading", error: null })
        try {
          const resp = await gsi.requestToken({ silent: true })
          const user = await gsi.fetchUserInfo(resp.access_token)
          set({
            status: "authed",
            accessToken: resp.access_token,
            tokenExpiresAt: Date.now() + resp.expires_in * 1000,
            user,
            error: null,
          })
          return true
        } catch {
          // Silent refresh failed — user must sign in explicitly.
          set({
            status: "idle",
            accessToken: null,
            tokenExpiresAt: null,
            error: null,
          })
          return false
        }
      },

      async signOut() {
        const token = get().accessToken
        if (token) {
          try {
            await gsi.revokeToken(token)
          } catch {
            /* best-effort revoke */
          }
        }
        set({
          status: "idle",
          accessToken: null,
          tokenExpiresAt: null,
          user: null,
          error: null,
        })
      },

      async ensureFreshToken() {
        const { accessToken, tokenExpiresAt } = get()
        if (
          accessToken &&
          tokenExpiresAt &&
          tokenExpiresAt - Date.now() > 60_000
        ) {
          return accessToken
        }
        const ok = await get().signInSilent()
        const fresh = get().accessToken
        if (!ok || !fresh) {
          throw new Error("Token refresh failed — sign in again")
        }
        return fresh
      },
    }),
    {
      name: "sb:auth",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persisted) => {
        // v0/v1 only persisted `user`. Bring it forward; clear tokens.
        const p = persisted as Partial<AuthState> | null
        return {
          user: p?.user ?? null,
          accessToken: null,
          tokenExpiresAt: null,
        } as Partial<AuthState>
      },
      partialize: (s) => ({
        user: s.user,
        accessToken: s.accessToken,
        tokenExpiresAt: s.tokenExpiresAt,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        const valid =
          state.accessToken &&
          state.tokenExpiresAt &&
          state.tokenExpiresAt - Date.now() > 60_000
        if (valid) {
          state.status = "authed"
        } else {
          // Expired or missing — clear stale token but keep user so the
          // sign-in flow can offer to resume the same account.
          state.accessToken = null
          state.tokenExpiresAt = null
          state.status = "idle"
        }
      },
    }
  )
)
