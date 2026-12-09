import { afterEach, describe, expect, it, vi } from 'vitest';

import { dateKeyKst, todayKst } from './DateUtil';

describe('KST 날짜 키 (M-007)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('dateKeyKst — KST 09시 전 시각도 그날 날짜', () => {
    // 2026-12-10 08:30 KST = 2026-12-09 23:30 UTC
    expect(dateKeyKst(new Date('2026-12-09T23:30:00Z'))).toBe('2026-12-10');
  });

  it('dateKeyKst — KST 자정 직전은 그날', () => {
    expect(dateKeyKst(new Date('2026-12-10T14:59:00Z'))).toBe('2026-12-10');
    expect(dateKeyKst(new Date('2026-12-10T15:00:00Z'))).toBe('2026-12-11');
  });

  it('todayKst — 09시 전에도 전날로 밀리지 않음', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T23:30:00Z'));
    expect(todayKst()).toBe('2026-12-10');
  });
});
