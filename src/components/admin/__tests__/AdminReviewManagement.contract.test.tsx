// @vitest-environment jsdom
// M-047 후기 화면 계약 — 공개 · 숨기기 · 지우기 · 검색이 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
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
    getReviews: vi.fn(),
    updateReviewVisibility: vi.fn(),
    deleteReview: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminReviewManagement from '../AdminReviewManagement';

const api = vi.mocked(adminApi);

const page = {
  content: [
    {
      reviewId: 11,
      title: '공개 후기',
      authorNickname: '민지',
      difficulty: 'EASY',
      dietMethods: '식단',
      isPublic: true,
      likes: 3,
      commentCount: 1,
      regDateTime: '2026-12-01T10:00:00',
    },
    {
      reviewId: 12,
      title: '숨긴 후기',
      authorNickname: '서준',
      difficulty: 'HARD',
      dietMethods: '운동',
      isPublic: false,
      likes: 0,
      commentCount: 0,
      regDateTime: '2026-12-02T10:00:00',
    },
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
        <AdminReviewManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

/** 줄 찾기 — 넓은 화면 표의 그 후기 줄 */
async function rowOf(title: string) {
  const cells = await screen.findAllByText(title);
  const row = cells.map((c) => c.closest('tr')).find(Boolean);
  if (!row) throw new Error(`${title} 줄이 없어요`);
  return row as HTMLElement;
}

// ── 화면마다 다른 손동작(옛 화면 → LDS 화면에서 바뀌는 곳은 여기만) ──
async function toggleVisibility(title: string) {
  const row = await rowOf(title);
  // LDS 화면: 줄 「숨기기」 · 「공개하기」 단추(옛 화면은 이름 없는 눈 아이콘 단추였다)
  fireEvent.click(within(row).getByRole('button', { name: /^(숨기기|공개하기)$/ }));
}
async function deleteReview(title: string) {
  const row = await rowOf(title);
  // LDS 화면: 줄 「지우기」 → 확인 창(ConfirmDialog) 「지우기」(옛 화면은 휴지통 아이콘 → 「삭제」였다)
  fireEvent.click(within(row).getByRole('button', { name: '지우기' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: '지우기' }));
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getReviews.mockResolvedValue({ data: page } as never);
  api.updateReviewVisibility.mockResolvedValue({ data: null } as never);
  api.deleteReview.mockResolvedValue({ data: null } as never);
});
afterEach(cleanup);

describe('후기 화면 계약', () => {
  it('목록을 그린다 — 첫 쪽 · 20개씩', async () => {
    renderScreen();
    expect((await screen.findAllByText('공개 후기')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('숨긴 후기').length).toBeGreaterThan(0);
    expect(api.getReviews).toHaveBeenCalledWith({
      search: undefined,
      page: 0,
      size: 20,
    });
  });

  it('공개 후기를 숨기면 updateReviewVisibility(id, false)', async () => {
    renderScreen();
    await toggleVisibility('공개 후기');
    await waitFor(() =>
      expect(api.updateReviewVisibility).toHaveBeenCalledWith(11, false)
    );
  });

  it('숨긴 후기를 공개하면 updateReviewVisibility(id, true)', async () => {
    renderScreen();
    await toggleVisibility('숨긴 후기');
    await waitFor(() =>
      expect(api.updateReviewVisibility).toHaveBeenCalledWith(12, true)
    );
  });

  it('지우기를 확인하면 deleteReview(id)', async () => {
    renderScreen();
    await deleteReview('공개 후기');
    await waitFor(() => expect(api.deleteReview).toHaveBeenCalledWith(11));
  });

  it('검색 — Enter 로 찾으면 search 값 · 첫 쪽', async () => {
    renderScreen();
    await screen.findAllByText('공개 후기');
    const box = screen.queryByRole('searchbox') ?? screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: '민지' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(() =>
      expect(api.getReviews).toHaveBeenCalledWith({
        search: '민지',
        page: 0,
        size: 20,
      })
    );
  });
});
