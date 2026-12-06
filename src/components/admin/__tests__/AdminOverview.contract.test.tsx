// @vitest-environment jsdom
// M-047 대시보드 계약 — 옛 화면 · LDS 화면이 같은 API 를 같은 값으로 부르고 같은 숫자를 보인다.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const adminApi = vi.hoisted(() => ({
  getStats: vi.fn(),
  getUserGrowth: vi.fn(),
  getWeightTrend: vi.fn(),
  getPlatformDistribution: vi.fn(),
  getRecentActivities: vi.fn(),
  getGramEconomySnapshot: vi.fn(),
}));
vi.mock('../../../services/api/admin.api.ts', () => ({ adminApi }));

import AdminOverview from '../AdminOverview';

const ok = <T,>(data: T) => Promise.resolve({ data });

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin/overview']}>
        <AdminOverview />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// jsdom 에는 ResizeObserver 가 없다 — LDS 차트가 잴 폭만 준다(LDS charts.test 와 같은 흉내)
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {
      this.cb([{ contentRect: { width: 360 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  adminApi.getStats.mockImplementation(() =>
    ok({
      totalUsers: 1234,
      newUsersThisWeek: 56,
      activeBattles: 7,
      totalReviews: 89,
      totalInquiries: 0,
      pendingInquiries: 0,
    })
  );
  adminApi.getUserGrowth.mockImplementation(() =>
    ok([{ label: '12-05', count: 3 }])
  );
  adminApi.getWeightTrend.mockImplementation(() =>
    ok([{ label: '12-05', count: 11 }])
  );
  adminApi.getPlatformDistribution.mockImplementation(() =>
    ok([
      { platform: 'TOSS', count: 30 },
      { platform: 'WEB', count: 10 },
    ])
  );
  adminApi.getRecentActivities.mockImplementation(() =>
    ok([
      {
        type: 'SIGNUP',
        message: '새벽님이 가입했어요',
        timestamp: new Date().toISOString(),
        platform: 'TOSS',
      },
    ])
  );
  adminApi.getGramEconomySnapshot.mockImplementation(() =>
    ok({
      totalEarned: 1,
      todayIssued: 1,
      circulating: 1,
      holdersCount: 1,
      avgBalance: 1,
      totalExchanged: 1,
      todayExchanged: 1,
      exchangeRate: 1,
    })
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** 기간 고르기 — 옛 화면은 버튼, LDS 화면은 알약 라디오(누르는 방법만 다르다) */
function pickPeriod(label: string, index: number) {
  const radios = screen.queryAllByRole('radio', { name: label });
  const target = radios.length
    ? radios[index]
    : screen.getAllByRole('button', { name: label })[index];
  fireEvent.click(target);
}

describe('대시보드 계약', () => {
  it('KPI 숫자 · 최근 활동 · 플랫폼 분포를 보인다', async () => {
    renderScreen();
    expect(await screen.findByText('1,234')).toBeTruthy();
    expect(screen.getByText('56')).toBeTruthy();
    expect(screen.getByText('89')).toBeTruthy();
    expect(await screen.findByText('새벽님이 가입했어요')).toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByText(/TOSS/).length).toBeGreaterThan(0)
    );
  });

  it('처음엔 일별로 부르고 기간을 바꾸면 그 기간으로 다시 부른다', async () => {
    renderScreen();
    await screen.findByText('1,234');
    expect(adminApi.getUserGrowth).toHaveBeenCalledWith('DAILY');
    expect(adminApi.getWeightTrend).toHaveBeenCalledWith('DAILY');
    pickPeriod('주별', 0);
    await waitFor(() =>
      expect(adminApi.getUserGrowth).toHaveBeenCalledWith('WEEKLY')
    );
    pickPeriod('월별', 1);
    await waitFor(() =>
      expect(adminApi.getWeightTrend).toHaveBeenCalledWith('MONTHLY')
    );
  });
});

describe('대시보드 정리 (M-047 새 요구)', () => {
  it('「그램 경제」 카드는 리워드로 옮겨 여기서 부르지 않는다', async () => {
    renderScreen();
    await screen.findByText('1,234');
    expect(adminApi.getGramEconomySnapshot).not.toHaveBeenCalled();
    expect(screen.queryByText('그램 경제')).toBeNull();
  });
});
