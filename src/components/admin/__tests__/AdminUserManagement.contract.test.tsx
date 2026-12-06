// @vitest-environment jsdom
// M-047 사용자 목록 계약 — 역할 · 상태 바꾸기 · 검색 · 상태 거르기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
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
    getUsers: vi.fn(),
    updateUserRole: vi.fn(),
    updateUserStatus: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminUserManagement from '../AdminUserManagement';

const api = vi.mocked(adminApi);

const user = (
  userId: number,
  nickname: string,
  role: string,
  status: string
) => ({
  userId,
  nickname,
  email: `${nickname}@example.com`,
  profileImageUrl: '',
  role,
  status,
  provider: 'kakao',
  platform: 'WEB',
  height: 170,
  regDateTime: '2026-12-01T10:00:00',
});

const page = {
  content: [
    user(1, '민지', 'USER', 'ACTIVE'),
    user(2, '서준', 'ADMIN', 'INACTIVE'),
  ],
  totalElements: 2,
  totalPages: 1,
  number: 0,
  size: 20,
};

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminUserManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function rowOf(nickname: string) {
  const cells = await screen.findAllByText(nickname);
  const row = cells.map((c) => c.closest('tr')).find(Boolean);
  if (!row) throw new Error(`${nickname} 줄이 없어요`);
  return row as HTMLElement;
}

// ── 화면마다 다른 손동작(옛 화면 → LDS 화면에서 바뀌는 곳은 여기만) ──
/** LDS 화면: 줄의 「관리자로 바꾸기」 · 「비활성화」 같은 단추 → 확인 창에서 같은 이름 단추(옛 화면은 줄 끝 「…」 메뉴 항목을 바로 눌렀다) */
async function rowAction(nickname: string, item: RegExp) {
  const row = await rowOf(nickname);
  fireEvent.click(within(row).getByRole('button', { name: item }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: item }));
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getUsers.mockResolvedValue({ data: page } as never);
  api.updateUserRole.mockResolvedValue({ data: null } as never);
  api.updateUserStatus.mockResolvedValue({ data: null } as never);
});
afterEach(cleanup);

describe('사용자 목록 계약', () => {
  it('줄을 누르면 상세 주소로 간다', async () => {
    renderScreen();
    const links = await screen.findAllByRole('link', { name: '민지' });
    expect(links[0].getAttribute('href')).toBe('/admin/users/1');
  });

  it('목록을 그린다 — 첫 쪽 · 20개씩', async () => {
    renderScreen();
    expect((await screen.findAllByText('민지')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('서준').length).toBeGreaterThan(0);
    expect(api.getUsers).toHaveBeenCalledWith({
      status: undefined,
      search: undefined,
      page: 0,
      size: 20,
    });
  });

  it('「이번 주 신규」 카드가 없다(첫 쪽만 센 틀린 숫자)', async () => {
    renderScreen();
    await screen.findAllByText('민지');
    expect(screen.queryByText('이번 주 신규')).toBeNull();
  });

  it('일반 사용자를 관리자로 → updateUserRole(id, ADMIN)', async () => {
    renderScreen();
    await rowAction('민지', /관리자로/);
    await waitFor(() =>
      expect(api.updateUserRole).toHaveBeenCalledWith(1, 'ADMIN')
    );
  });

  it('관리자를 일반 사용자로 → updateUserRole(id, USER)', async () => {
    renderScreen();
    await rowAction('서준', /일반 사용자로/);
    await waitFor(() =>
      expect(api.updateUserRole).toHaveBeenCalledWith(2, 'USER')
    );
  });

  it('활성 사용자 비활성화 → updateUserStatus(id, INACTIVE)', async () => {
    renderScreen();
    await rowAction('민지', /비활성화/);
    await waitFor(() =>
      expect(api.updateUserStatus).toHaveBeenCalledWith(1, 'INACTIVE')
    );
  });

  it('비활성 사용자 활성화 → updateUserStatus(id, ACTIVE)', async () => {
    renderScreen();
    await rowAction('서준', /^활성화/);
    await waitFor(() =>
      expect(api.updateUserStatus).toHaveBeenCalledWith(2, 'ACTIVE')
    );
  });

  it('검색 — Enter 로 찾으면 search 값 · 첫 쪽', async () => {
    renderScreen();
    await screen.findAllByText('민지');
    const box = screen.queryByRole('searchbox') ?? screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: '민' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(() =>
      expect(api.getUsers).toHaveBeenCalledWith({
        status: undefined,
        search: '민',
        page: 0,
        size: 20,
      })
    );
  });

  it('상태 거르기 — 비활성 고르면 status INACTIVE', async () => {
    renderScreen();
    await screen.findAllByText('민지');
    fireEvent.click(screen.getByRole('button', { name: '비활성' }));
    await waitFor(() =>
      expect(api.getUsers).toHaveBeenCalledWith({
        status: 'INACTIVE',
        search: undefined,
        page: 0,
        size: 20,
      })
    );
  });
});
