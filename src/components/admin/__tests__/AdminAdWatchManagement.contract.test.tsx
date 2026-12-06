// @vitest-environment jsdom
// M-047 광고 화면 계약 — 토스광고 위치 설정 저장이 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getAdWatchSummary: vi.fn(),
    getAdWatchHistory: vi.fn(),
    getTossAdConfigs: vi.fn(),
    updateTossAdConfig: vi.fn(),
    getSelfBanners: vi.fn(),
    createSelfBanner: vi.fn(),
    updateSelfBanner: vi.fn(),
    deleteSelfBanner: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminAdWatchManagement from '../AdminAdWatchManagement';

const api = vi.mocked(adminApi);

const weightBonus = {
  position: 'WEIGHT_AD_BONUS',
  tossAdRatio: 30,
  tossAdGroupId: 'g-1',
  isTossAdEnabled: true,
  tossImageAdGroupId: null,
  tossImageAdRatio: 0,
  isTossImageAdEnabled: false,
  tossBannerAdGroupId: null,
  tossBannerAdRatio: 0,
  isTossBannerAdEnabled: false,
  tossInterstitialAdGroupId: null,
  isTossInterstitialAdEnabled: false,
  rewardedAdRatio: 100,
  rewardedAdGrams: 1,
  interstitialAdGrams: 1,
  frequencyLimitEnabled: false,
  dailyImpressionLimit: null,
};

/** 저장 값의 기본(설정이 없는 위치) */
const defaults = {
  tossAdRatio: 30,
  tossAdGroupId: null,
  isTossAdEnabled: false,
  tossImageAdGroupId: null,
  tossImageAdRatio: 0,
  isTossImageAdEnabled: false,
  tossBannerAdGroupId: null,
  tossBannerAdRatio: 0,
  isTossBannerAdEnabled: false,
  tossInterstitialAdGroupId: null,
  isTossInterstitialAdEnabled: false,
  rewardedAdRatio: 100,
  rewardedAdGrams: 1,
  interstitialAdGrams: 1,
  frequencyLimitEnabled: false,
  dailyImpressionLimit: null,
};

function renderScreen(path = '/admin/ads') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AdminAdWatchManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getAdWatchSummary.mockResolvedValue({
    data: { totalWatchCount: 10, todayWatchCount: 2, uniqueUsers: 5, todayUniqueUsers: 1, locationStats: [] },
  } as never);
  api.getAdWatchHistory.mockResolvedValue({ data: { content: [], totalElements: 0, totalPages: 0 } } as never);
  api.getTossAdConfigs.mockResolvedValue({ data: [weightBonus] } as never);
  api.updateTossAdConfig.mockResolvedValue({ data: {} } as never);
  api.getSelfBanners.mockResolvedValue({ data: [] } as never);
});
afterEach(cleanup);

/** 「토스광고 설정」 하위 탭으로 간다 */
async function openTossConfig() {
  renderScreen();
  fireEvent.click(await screen.findByRole('tab', { name: '토스광고 설정' }));
  await screen.findByDisplayValue('g-1');
}

describe('광고 화면 계약', () => {
  it('리워드 광고 위치 — 고친 그룹 ID 와 나머지 값 그대로 updateTossAdConfig', async () => {
    await openTossConfig();
    fireEvent.change(screen.getByDisplayValue('g-1'), { target: { value: 'g-2' } });
    fireEvent.click(screen.getAllByRole('button', { name: '저장' })[0]);
    await waitFor(() =>
      expect(api.updateTossAdConfig).toHaveBeenCalledWith('WEIGHT_AD_BONUS', {
        ...defaults,
        tossAdGroupId: 'g-2',
        isTossAdEnabled: true,
      })
    );
  });

  it('작은배너 위치 — 켜고 저장하면 isTossBannerAdEnabled true · 빈 ID 는 null', async () => {
    await openTossConfig();
    fireEvent.click(screen.getByRole('radio', { name: '작은배너 광고' }));
    await screen.findByText('홈(대시보드) 상단');
    fireEvent.click(screen.getAllByRole('checkbox', { name: '작은배너 광고 활성화' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: '저장' })[0]);
    await waitFor(() =>
      expect(api.updateTossAdConfig).toHaveBeenCalledWith('HOME_TOP', { ...defaults, isTossBannerAdEnabled: true })
    );
  });
});

describe('광고 화면 — 하위 탭 주소 (LDS)', () => {
  it('주소 ?tab=tossAdConfig 로 열면 토스광고 설정이 바로 뜬다', async () => {
    renderScreen('/admin/ads?tab=tossAdConfig');
    await screen.findByDisplayValue('g-1');
    const selected = screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true');
    expect(selected?.textContent).toBe('토스광고 설정');
    expect(api.getAdWatchSummary).not.toHaveBeenCalled();
  });

  it('탭을 바꾸면 그 탭 화면으로 — 자체 배너', async () => {
    renderScreen();
    fireEvent.click(await screen.findByRole('tab', { name: '자체 배너' }));
    await waitFor(() => expect(api.getSelfBanners).toHaveBeenCalled());
  });
});
