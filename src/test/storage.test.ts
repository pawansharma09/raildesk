import { describe, expect, it } from 'vitest';
import { getLocalDateKey } from '../lib/storage';

describe('Local date key for midnight reset', () => {
  it('formats local calendar dates consistently across days', () => {
    const dayOne = new Date(2026, 11, 14, 23, 59, 59);
    const dayTwo = new Date(2026, 11, 15, 0, 0, 1);

    expect(getLocalDateKey(dayOne)).toBe('2026-12-14');
    expect(getLocalDateKey(dayTwo)).toBe('2026-12-15');
    expect(getLocalDateKey(dayOne)).not.toBe(getLocalDateKey(dayTwo));
  });
});
