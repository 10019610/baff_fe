// @vitest-environment jsdom
// M-047 사용자 상세 계약 — 역할 · 상태 바꾸기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getUserDetail: vi.fn(),
    updateUserRole: vi.fn(),
    updateUserStatus: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminUserDetail from '../AdminUserDetail';

const api = vi.mocked(adminApi);

const detail = (role: string, status: string) => ({
  userId: 7,
  nickname: '민지',
  email: 'minji@example.com',
  profileImageUrl: '',
  role,
  status,
  provider: 'kakao',
  platform: 'WEB',
  height: 165,
  regDateTime: '2026-12-01T10:00:00',
  totalWeightRecords: 31,
  totalGoals: 2,
  totalBattles: 4,
  totalReviews: 1,
  pieceBalance: 1234,
});

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminUserDetail userId={7} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// ── 화면마다 다른 손동작(옛 화면 → LDS 화면에서 바뀌는 곳은 여기만) ──
/** LDS 화면: 단추 → 확인 창에서 같은 이름 단추(옛 화면은 단추를 누르면 바로 바꿨다) */
async function act(name: RegExp) {
  fireEvent.click(await screen.findByRole('button', { name }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name }));
}

beforeEach(() => {
  vi.clearAllMocks();
  api.updateUserRole.mockResolvedValue({ data: null } as never);
  api.updateUserStatus.mockResolvedValue({ data: null } as never);
});
afterEach(cleanup);

describe('사용자 상세 계약', () => {
  it('상세를 그린다 — getUserDetail(id) · 활동 숫자 · 조각 잔액', async () => {
    api.getUserDetail.mockResolvedValue({
      data: detail('USER', 'ACTIVE'),
    } as never);
    renderScreen();
    expect((await screen.findAllByText('민지')).length).toBeGreaterThan(0);
    expect(api.getUserDetail).toHaveBeenCalledWith(7);
    expect(screen.getByText('31')).toBeTruthy();
    expect(screen.getByText('1,234')).toBeTruthy();
  });

  it('관리자로 → updateUserRole(id, ADMIN)', async () => {
    api.getUserDetail.mockResolvedValue({
      data: detail('USER', 'ACTIVE'),
    } as never);
    renderScreen();
    await act(/관리자로/);
    await waitFor(() =>
      expect(api.updateUserRole).toHaveBeenCalledWith(7, 'ADMIN')
    );
  });

  it('관리자를 일반 사용자로 → updateUserRole(id, USER)', async () => {
    api.getUserDetail.mockResolvedValue({
      data: detail('ADMIN', 'ACTIVE'),
    } as never);
    renderScreen();
    await act(/일반 사용자로/);
    await waitFor(() =>
      expect(api.updateUserRole).toHaveBeenCalledWith(7, 'USER')
    );
  });

  it('비활성화 → updateUserStatus(id, INACTIVE)', async () => {
    api.getUserDetail.mockResolvedValue({
      data: detail('USER', 'ACTIVE'),
    } as never);
    renderScreen();
    await act(/비활성화/);
    await waitFor(() =>
      expect(api.updateUserStatus).toHaveBeenCalledWith(7, 'INACTIVE')
    );
  });

  it('활성화 → updateUserStatus(id, ACTIVE)', async () => {
    api.getUserDetail.mockResolvedValue({
      data: detail('USER', 'INACTIVE'),
    } as never);
    renderScreen();
    await act(/^활성화/);
    await waitFor(() =>
      expect(api.updateUserStatus).toHaveBeenCalledWith(7, 'ACTIVE')
    );
  });
});
