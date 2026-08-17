import { rangesOverlap } from './date-range';

function range(startAt: string, endAt: string) {
  return { startAt: new Date(startAt), endAt: new Date(endAt) };
}

describe('rangesOverlap', () => {
  it('detects a full overlap', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-08-12T00:00:00Z', '2026-08-13T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it('detects a partial overlap at the start', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-08-08T00:00:00Z', '2026-08-11T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it('detects a partial overlap at the end', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-08-14T00:00:00Z', '2026-08-20T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it('treats back-to-back bookings (one ends exactly when the other starts) as non-overlapping', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-08-15T00:00:00Z', '2026-08-18T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(false);
  });

  it('returns false for entirely disjoint ranges', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-09-01T00:00:00Z', '2026-09-05T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(false);
  });

  it('is symmetric', () => {
    const a = range('2026-08-10T00:00:00Z', '2026-08-15T00:00:00Z');
    const b = range('2026-08-12T00:00:00Z', '2026-08-20T00:00:00Z');
    expect(rangesOverlap(a, b)).toBe(rangesOverlap(b, a));
  });
});
