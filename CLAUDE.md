# CLAUDE.md

Kanban app where **each board is a Google Sheet the user owns**. Frontend-only SPA, no backend. Read this file first; only open `../STATUS.md` for deep phase history.

## Run

```bash
cd sheetboard
npm run dev      # localhost:5173
npm run build    # tsc -b && vite build → dist/
npx eslint src   # 6 pre-existing errors are known debt, not yours to fix
```

`.env.local` needs `VITE_GOOGLE_CLIENT_ID` and `VITE_GOOGLE_API_KEY` (gitignored, already present).

## Status

Phases 1–7 shipped. **Phase 8 (ship: README, Cloudflare Pages, smoke test) is next** — see `../STATUS.md` Phase 8.

## Stack

Vite 8 · React 19 · TS · Tailwind **v3** · shadcn **v2** · React Router v6 · TanStack Query v5 · Zustand v5 (persist) · dnd-kit · zod · sonner. Add shadcn primitives only with `npx shadcn@2.10.0 add <name> --yes` (v4 breaks Tailwind v3).

## Invariants (easy to break — don't)

- **Mutations trust the optimistic update.** `useUpdateTask`/`useDeleteTask`/`useRebalanceColumn` invalidate the board query **only in `onError`**, never `onSettled`. An immediate refetch races Sheets' read-after-write consistency and reverts moves. The 5s poll reconciles steady state.
- All Sheets calls go through `authedFetch` in `lib/sheets.ts`. Never `fetch` with a token from a component.
- `TaskRow._row` = 1-indexed sheet row; `_row === -1` = optimistic, not yet persisted (skip sheet writes / disable delete).
- Columns are **per-board data**, not an enum. Source of truth: `_meta` cell B5 (`columns` JSON). Legacy v1 boards fall back to Kanban default. Column colors are derived by index (`colorForIndex`), never stored.
- `order` is sparse-integer (`ORDER_STEP=1024`). On a tight gap (`gapTooTight`) the drag path rebalances the whole column in one `batchWriteOrders` instead of writing a colliding midpoint.
- Two CSS-var namespaces coexist in `index.css`: shadcn HSL vars + SheetBoard `--sb-*`. tailwind.config maps both. Color tokens: `done` (green), `progress` (amber), `destructive` (red), `brand`.
- Keyboard shortcuts + `ShortcutsDialog` are global (mounted once in `AppShell`). Don't re-call `useKeyboardShortcuts` per route.

## File map

| Need to… | File |
|---|---|
| Sheet I/O, schema read/write, `_meta`, batch order writes | `lib/sheets.ts` |
| Mutations (create/update/delete/move/rebalance) | `hooks/useTaskMutations.ts` |
| Board query + 5s poll | `hooks/useBoard.ts` |
| Drag logic | `routes/BoardView.tsx` (handleDragStart/Over/End) |
| Ordering math | `lib/order.ts` |
| Templates + column palette | `lib/templates.ts` |
| Shortcuts | `hooks/useKeyboardShortcuts.ts` + `store/uiStore.ts` |
| Sync dot state | `store/syncStore.ts` + `components/layout/SyncIndicator.tsx` |
| Theme tokens | `index.css` + `tailwind.config.js` |
| Auth flow | `hooks/useAuth.ts`, `store/authStore.ts`, `lib/gsi.ts` |

State stores: `authStore` (token+user, persisted, per-`user.sub`), `boardsStore` (boards index, persisted), `uiStore` (drawer/modal/shortcuts flags), `syncStore` (sync indicator, in-memory).

## Conventions

- Double quotes in TS, single in HTML. No comments that restate code — only non-obvious *why*.
- Don't create new markdown docs unless asked. Toasts: `toast.success/error` (sonner).
- Lazy-load dialogs/heavy routes with `React.lazy` + `Suspense` (see `BoardView.tsx`, `App.tsx`). Initial bundle ~136 KB gzipped — keep it there.
- Dialog "reset on close" via `useEffect(... if (!open) setX)` is the established pattern (lint flags it; it's accepted debt across all dialogs).
