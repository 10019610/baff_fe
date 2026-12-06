// @vitest-environment jsdom
// M-047 대결 화면 계약 — 읽기 전용 목록 · 상태 거르기 · 쪽 넘기기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: { getBattles: vi.fn() },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminBattleManagement from '../AdminBattleManagement';

const api = vi.mocked(adminApi);

const battle = (id: number, name: string, status: string) => ({
  battleId: id,
  entryCode: `CODE${id}`,
  name,
  hostNickname: '민지',
  participantCount: 2,
  maxParticipants: 4,
  status,
  durationDays: 14,
  betAmount: 10000,
  startDate: '2026-12-01',
  endDate: '2026-12-15',
  regDateTime: '2026-11-30T10:00:00',
});

const page = {
  content: [
    battle(1, '12월 감량방', 'WAITING'),
    battle(2, '연말 대결', 'IN_PROGRESS'),
  ],
  totalElements: 45,
  totalPages: 3,
  number: 0,
  size: 20,
};

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminBattleManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getBattles.mockResolvedValue({ data: page } as never);
});
afterEach(cleanup);

describe('대결 화면 계약', () => {
  it('목록을 그린다 — 첫 쪽 · 20개씩 · 상태 거르기 없음', async () => {
    renderScreen();
    expect((await screen.findAllByText('12월 감량방')).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText('연말 대결').length).toBeGreaterThan(0);
    expect(api.getBattles).toHaveBeenCalledWith({
      status: undefined,
      page: 0,
      size: 20,
    });
  });

  it('상태 거르기 — 대기 고르면 status WAITING · 첫 쪽', async () => {
    renderScreen();
    await screen.findAllByText('12월 감량방');
    fireEvent.click(screen.getByRole('button', { name: /^대기/ }));
    await waitFor(() =>
      expect(api.getBattles).toHaveBeenCalledWith({
        status: 'WAITING',
        page: 0,
        size: 20,
      })
    );
  });

  it('다음 쪽 — page 1', async () => {
    renderScreen();
    await screen.findAllByText('12월 감량방');
    fireEvent.click(screen.getByRole('button', { name: /다음/ }));
    await waitFor(() =>
      expect(api.getBattles).toHaveBeenCalledWith({
        status: undefined,
        page: 1,
        size: 20,
      })
    );
  });
});
