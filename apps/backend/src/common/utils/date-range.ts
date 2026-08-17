export interface DateRange {
  startAt: Date;
  endAt: Date;
}

/**
 * Two half-open ranges [startAt, endAt) overlap iff each starts before the
 * other ends. Back-to-back bookings (one ends exactly when the next starts)
 * are treated as non-overlapping so a car can be picked up the moment the
 * previous rental ends.
 */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.startAt < b.endAt && b.startAt < a.endAt;
}
