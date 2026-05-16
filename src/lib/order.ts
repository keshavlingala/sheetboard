// Sparse-integer ordering for kanban rows.
//
// Each task carries an `order: number`. When dropping a task between two
// neighbors, the new order is the midpoint of their orders. When inserting
// at an end, we step by STEP. If gaps get too small to find a unique
// midpoint, the caller should `rebalance` the column.

export const ORDER_STEP = 1024
const MIN_GAP = 2

export function orderAtEnd(maxExisting: number | null): number {
  if (maxExisting == null) return ORDER_STEP
  return Math.floor(maxExisting) + ORDER_STEP
}

export function orderAtStart(minExisting: number | null): number {
  if (minExisting == null) return ORDER_STEP
  return Math.floor(minExisting) - ORDER_STEP
}

export function orderBetween(a: number, b: number): number {
  // Caller is responsible for `a < b`. Returns the integer midpoint.
  return Math.floor((a + b) / 2)
}

export function gapTooTight(a: number, b: number): boolean {
  return Math.abs(b - a) < MIN_GAP
}

// Re-space an array of items along ORDER_STEP, preserving order.
export function rebalanceOrders<T extends { order: number }>(
  items: T[]
): T[] {
  return items
    .slice()
    .sort((x, y) => x.order - y.order)
    .map((item, i) => ({ ...item, order: (i + 1) * ORDER_STEP }))
}
