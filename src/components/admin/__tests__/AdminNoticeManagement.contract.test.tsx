// @vitest-environment jsdom
// M-047 공지 화면 계약 — 쓰기 · 고치기 · 게시 켜고 끄기 · 지우기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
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
    getNotices: vi.fn(),
    createNotice: vi.fn(),
    updateNotice: vi.fn(),
    deleteNotice: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminNoticeManagement from '../AdminNoticeManagement';

const api = vi.mocked(adminApi);
const ok = { data: {} } as never;

const notices = [
  {
    id: 3,
    title: '점검 안내',
    content: '점검 내용',
    isActive: true,
    regDateTime: '2026-12-01T10:00:00',
    modDateTime: '2026-12-02T10:00:00',
  },
];

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminNoticeManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getNotices.mockResolvedValue({ data: notices } as never);
  api.createNotice.mockResolvedValue(ok);
  api.updateNotice.mockResolvedValue(ok);
  api.deleteNotice.mockResolvedValue(ok);
});
afterEach(cleanup);

/** 공지 한 줄의 작업 단추 — 이름으로 찾는다 */
async function rowButton(name: string) {
  await screen.findByText('점검 안내');
  return screen.getByRole('button', { name });
}

describe('공지 화면 계약', () => {
  it('새 공지 — 앞뒤 공백을 지운 제목 · 본문으로 createNotice', async () => {
    renderScreen();
    fireEvent.click(await screen.findByRole('button', { name: /새 공지/ }));
    fireEvent.change(screen.getByPlaceholderText(/제목/), {
      target: { value: '  새 제목 ' },
    });
    fireEvent.change(screen.getByPlaceholderText(/본문/), {
      target: { value: ' 새 본문  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: '등록' }));
    await waitFor(() =>
      expect(api.createNotice).toHaveBeenCalledWith('새 제목', '새 본문')
    );
  });

  it('제목이 비면 등록 단추가 꺼져 있다', async () => {
    renderScreen();
    fireEvent.click(await screen.findByRole('button', { name: /새 공지/ }));
    fireEvent.change(screen.getByPlaceholderText(/본문/), {
      target: { value: '본문만' },
    });
    expect(
      (screen.getByRole('button', { name: '등록' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('고치기 — 제목 · 본문으로 updateNotice', async () => {
    renderScreen();
    fireEvent.click(await rowButton('수정'));
    fireEvent.change(screen.getByDisplayValue('점검 안내'), {
      target: { value: '점검 안내 2' },
    });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.updateNotice).toHaveBeenCalledWith(3, {
        title: '점검 안내 2',
        content: '점검 내용',
      })
    );
  });

  it('게시 스위치 — isActive 를 뒤집어 updateNotice', async () => {
    renderScreen();
    await screen.findByText('점검 안내');
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() =>
      expect(api.updateNotice).toHaveBeenCalledWith(3, { isActive: false })
    );
  });

  it('지우기 — 확인 뒤 deleteNotice', async () => {
    renderScreen();
    fireEvent.click(await rowButton('삭제'));
    const dialog = await screen.findByRole('dialog');
    expect(api.deleteNotice).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: '지우기' }));
    await waitFor(() => expect(api.deleteNotice).toHaveBeenCalledWith(3));
  });
});
