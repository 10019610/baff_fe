// @vitest-environment jsdom
// M-047 활동 내역 계약 — 하위 탭 여섯이 같은 API 를 같은 쪽 · 크기로 부르고 줄을 보인다.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const adminApi = vi.hoisted(() => ({
  getActivities: vi.fn(),
  getLoginHistories: vi.fn(),
  getWeightHistories: vi.fn(),
  getRewardHistories: vi.fn(),
  getRewardExchanges: vi.fn(),
  getAttendanceHistories: vi.fn(),
}));
vi.mock('../../../services/api/admin.api.ts', () => ({ adminApi }));

import AdminHistoryManagement from '../AdminHistoryManagement';

/** 서버 쪽 응답 — totalElements 는 쪽 크기 20 기준으로 totalPages 와 맞춘다 */
const page = <T,>(content: T[], totalPages = 1) =>
  Promise.resolve({
    data: {
      content,
      totalElements: totalPages > 1 ? 20 * (totalPages - 1) + 5 : content.length,
      totalPages,
      number: 0,
      size: 20,
    },
  });

let search = '';
function Where() {
  search = useLocation().search;
  return null;
}

function renderAt(path = '/admin/history') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/admin/history"
            element={
              <>
                <AdminHistoryManagement />
                <Where />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/** 하위 탭 고르기 — 옛 화면은 버튼, LDS 화면은 밑줄 탭 */
function openTab(name: string) {
  const tab =
    screen.queryByRole('tab', { name }) ?? screen.getByRole('button', { name });
  fireEvent.click(tab);
}

beforeEach(() => {
  adminApi.getActivities.mockImplementation(() =>
    page([
      {
        type: 'SIGNUP',
        userId: 7,
        nickname: '새벽',
        summary: '회원가입 완료',
        amount: 0,
        refId: 1,
        occurredAt: '2026-12-01T10:00:00',
      },
    ])
  );
  adminApi.getLoginHistories.mockImplementation(() =>
    page(
      [
        {
          id: 1,
          userId: 8,
          nickname: '노을',
          userAgent: 'Mozilla/5.0 TestAgent',
          loginDateTime: '2026-12-02T09:00:00',
        },
      ],
      3
    )
  );
  adminApi.getWeightHistories.mockImplementation(() =>
    page([
      {
        id: 2,
        userId: 9,
        nickname: '아침',
        weight: 61.5,
        recordDate: '2026-12-03',
        regDateTime: '2026-12-03T08:00:00',
      },
    ])
  );
  adminApi.getRewardHistories.mockImplementation(() =>
    page([
      {
        id: 3,
        userId: 10,
        nickname: '저녁',
        rewardType: 'ATTENDANCE',
        amount: 15,
        status: 'SUCCESS',
        regDateTime: '2026-12-03T08:00:00',
      },
    ])
  );
  adminApi.getRewardExchanges.mockImplementation(() =>
    page([
      {
        exchangeId: 4,
        userId: 11,
        nickname: '한낮',
        pieceAmount: 300,
        exchangeAmount: 30,
        status: 'SUCCESS',
        regDateTime: '2026-12-03T08:00:00',
      },
    ])
  );
  adminApi.getAttendanceHistories.mockImplementation(() =>
    page([
      {
        id: 5,
        userId: 12,
        nickname: '자정',
        attendanceDate: '2026-12-04',
        streakCount: 4,
        regDateTime: '2026-12-04T08:00:00',
      },
    ])
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('활동 내역 계약', () => {
  it('처음엔 활동기록을 0쪽 · 50건으로 부르고 줄을 보인다', async () => {
    renderAt();
    expect(await screen.findByText('회원가입 완료')).toBeTruthy();
    expect(screen.getAllByText('새벽').length).toBeGreaterThan(0);
    expect(adminApi.getActivities).toHaveBeenCalledWith({ page: 0, size: 50 });
  });

  it.each([
    ['로그인 내역', 'getLoginHistories', 'Mozilla/5.0 TestAgent'],
    ['체중 기록', 'getWeightHistories', '아침'],
    ['리워드 적립', 'getRewardHistories', '저녁'],
    ['환전 내역', 'getRewardExchanges', '한낮'],
    ['출석 내역', 'getAttendanceHistories', '자정'],
  ] as const)(
    '「%s」 탭은 %s 를 0쪽 · 20건으로 부른다',
    async (tab, fn, text) => {
      renderAt();
      await screen.findByText('회원가입 완료');
      openTab(tab);
      await waitFor(() =>
        expect(screen.getAllByText(text).length).toBeGreaterThan(0)
      );
      expect(adminApi[fn]).toHaveBeenCalledWith({ page: 0, size: 20 });
    }
  );

  it('다음 쪽을 누르면 1쪽을 부른다', async () => {
    renderAt();
    await screen.findByText('회원가입 완료');
    openTab('로그인 내역');
    await screen.findAllByText('Mozilla/5.0 TestAgent');
    fireEvent.click(screen.getByRole('button', { name: /다음/ }));
    await waitFor(() =>
      expect(adminApi.getLoginHistories).toHaveBeenCalledWith({
        page: 1,
        size: 20,
      })
    );
  });
});

describe('활동 내역 주소 (M-047 새 요구)', () => {
  it('?tab=weight 로 열면 체중 기록 탭이 열리고, 탭을 바꾸면 주소에 남는다', async () => {
    renderAt('/admin/history?tab=weight');
    await waitFor(() =>
      expect(screen.getAllByText('아침').length).toBeGreaterThan(0)
    );
    expect(adminApi.getActivities).not.toHaveBeenCalled();
    openTab('출석 내역');
    await waitFor(() => expect(search).toContain('tab=attendance'));
  });
});
