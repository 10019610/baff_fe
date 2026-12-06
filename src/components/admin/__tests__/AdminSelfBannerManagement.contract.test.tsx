// @vitest-environment jsdom
// M-047 자체 배너 계약 — 추가 · 노출 켜고 끄기 · 지우기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getSelfBanners: vi.fn(),
    createSelfBanner: vi.fn(),
    updateSelfBanner: vi.fn(),
    deleteSelfBanner: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminSelfBannerManagement from '../AdminSelfBannerManagement';

const api = vi.mocked(adminApi);
const ok = { data: {} } as never;

const banner = {
  id: 5,
  bannerType: 'NOTICE',
  position: 'HOME_TOP',
  title: '배너 A',
  imageUrl: 'https://img/a.png',
  linkUrl: '/notice/1',
  enabled: true,
  priority: 100,
  dailyImpressionLimit: null,
};

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminSelfBannerManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getSelfBanners.mockResolvedValue({ data: [banner] } as never);
  api.createSelfBanner.mockResolvedValue(ok);
  api.updateSelfBanner.mockResolvedValue(ok);
  api.deleteSelfBanner.mockResolvedValue(ok);
});
afterEach(cleanup);

describe('자체 배너 계약', () => {
  it('추가 — 상한 0 이면 dailyImpressionLimit 없이 createSelfBanner', async () => {
    renderScreen();
    await screen.findByText('배너 A');
    fireEvent.click(screen.getByRole('button', { name: /추가/ }));
    fireEvent.change(screen.getByPlaceholderText(/새 공지사항/), { target: { value: '새 배너' } });
    fireEvent.change(screen.getByPlaceholderText('https://...'), { target: { value: 'https://img/b.png' } });
    fireEvent.change(screen.getByPlaceholderText(/intoss/), { target: { value: 'intoss://onlyme' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.createSelfBanner).toHaveBeenCalledWith({
        bannerType: 'NOTICE',
        position: 'HOME_TOP',
        title: '새 배너',
        imageUrl: 'https://img/b.png',
        linkUrl: 'intoss://onlyme',
        priority: 100,
      })
    );
  });

  it('노출 켜고 끄기 — enabled 를 뒤집어 updateSelfBanner', async () => {
    renderScreen();
    await screen.findByText('배너 A');
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(api.updateSelfBanner).toHaveBeenCalledWith(5, { enabled: false }));
  });

  it('지우기 — 확인 뒤 deleteSelfBanner', async () => {
    renderScreen();
    await screen.findByText('배너 A');
    fireEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(api.deleteSelfBanner).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: '지우기' }));
    await waitFor(() => expect(api.deleteSelfBanner).toHaveBeenCalledWith(5));
  });
});
