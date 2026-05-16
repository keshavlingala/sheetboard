import { create } from "zustand"

interface SyncState {
  // Count of successful sheet writes this session.
  savedCount: number
  // Epoch ms of the last successful write, or null if none yet.
  lastSyncAt: number | null
  // Message of the most recent failed write, or null when healthy.
  lastError: string | null

  reportSuccess: () => void
  reportError: (message: string) => void
  clearError: () => void
}

export const useSyncStore = create<SyncState>((set) => ({
  savedCount: 0,
  lastSyncAt: null,
  lastError: null,

  reportSuccess: () =>
    set((s) => ({
      savedCount: s.savedCount + 1,
      lastSyncAt: Date.now(),
      lastError: null,
    })),
  reportError: (message) => set({ lastError: message }),
  clearError: () => set({ lastError: null }),
}))
