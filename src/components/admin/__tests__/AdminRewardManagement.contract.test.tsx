// @vitest-environment jsdom
// M-047 리워드 화면 계약 — 설정 추가 · 고치기 · 켜고 끄기가 같은 API 를 같은 값으로 부른다(옛 화면 · LDS 화면 모두 통과).
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getRewardSummary: vi.fn(),
    getGramEconomySnapshot: vi.fn(),
    getRewardConfigs: vi.fn(),
    getRewardExchanges: vi.fn(),
    createRewardConfig: vi.fn(),
    updateRewardConfig: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminRewardManagement from '../AdminRewardManagement';

const api = vi.mocked(adminApi);
const ok = { data: {} } as never;

const config = {
  configId: 9,
  rewardType: 'REVIEW',
  pieceAmount: 2,
  promotionCode: null,
  description: '리뷰 보상',
  active: true,
  regDateTime: '2026-12-01T10:00:00',
  modDateTime: '2026-12-02T10:00:00',
};

const summary = {
  totalIssuedPieces: 1000,
  totalBurnedPieces: 100,
  currentCirculating: 900,
  totalExchangeAmount: 5000,
  todayIssuedPieces: 10,
  todayBurnedPieces: 1,
  activeRewardUsers: 42,
  pendingExchanges: 3,
};

const gram = {
  totalEarned: 1000,
  todayIssued: 10,
  circulating: 900,
  holdersCount: 30,
  avgBalance: 31,
  totalExchanged: 100,
  todayExchanged: 1,
  exchangeRate: 12.3,
};

function renderScreen(path = '/admin/rewards') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AdminRewardManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getRewardSummary.mockResolvedValue({ data: summary } as never);
  api.getGramEconomySnapshot.mockResolvedValue({ data: gram } as never);
  api.getRewardConfigs.mockResolvedValue({
    data: { content: [config], totalElements: 1, totalPages: 1 },
  } as never);
  api.getRewardExchanges.mockResolvedValue({ data: { content: [], totalElements: 0, totalPages: 0 } } as never);
  api.createRewardConfig.mockResolvedValue(ok);
  api.updateRewardConfig.mockResolvedValue(ok);
});
afterEach(cleanup);

/** 「설정」 하위 탭으로 간다 */
async function openConfig() {
  renderScreen();
  fireEvent.click(await screen.findByRole('tab', { name: '설정' }));
  await screen.findByText('리뷰 보상');
}

describe('리워드 화면 계약', () => {
  it('설정 추가 — 기본 종류 · 수량으로 createRewardConfig(enabled true)', async () => {
    await openConfig();
    fireEvent.click(screen.getByRole('button', { name: /설정 추가/ }));
    fireEvent.change(screen.getByPlaceholderText(/체중 기록 시 1g/), { target: { value: '체중 기록 보상' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.createRewardConfig).toHaveBeenCalledWith({
        rewardType: 'WEIGHT_LOG',
        amount: 1,
        dailyLimit: 1,
        description: '체중 기록 보상',
        enabled: true,
      })
    );
  });

  it('고치기 — 일일 제한 0 은 빼고 · 빈 코드는 null 로 updateRewardConfig', async () => {
    await openConfig();
    fireEvent.click(screen.getByRole('button', { name: '수정' }));
    fireEvent.change(screen.getByDisplayValue('2'), { target: { value: '3' } });
    fireEvent.change(screen.getByDisplayValue('리뷰 보상'), { target: { value: '리뷰 보상 2' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(api.updateRewardConfig).toHaveBeenCalledWith(9, {
        amount: 3,
        description: '리뷰 보상 2',
        promotionCode: null,
      })
    );
  });

  it('켜고 끄기 — active 를 뒤집어 updateRewardConfig', async () => {
    await openConfig();
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(api.updateRewardConfig).toHaveBeenCalledWith(9, { enabled: false }));
  });
});

describe('리워드 화면 — 하위 탭 정리 · 현황 숫자 (LDS)', () => {
  it('하위 탭은 현황 · 설정 둘뿐(조각 경제 · 통계 · 환전 지움)', async () => {
    renderScreen();
    const tabs = await screen.findAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['현황', '설정']);
    expect(api.getRewardExchanges).not.toHaveBeenCalled();
  });

  it('현황 — 평균 보유 · 환전율을 그램 경제 스냅샷에서 보인다', async () => {
    renderScreen();
    await screen.findByText('평균 보유');
    expect(api.getGramEconomySnapshot).toHaveBeenCalled();
    expect(screen.getByText('31g')).toBeTruthy();
    expect(screen.getByText('환전율')).toBeTruthy();
    expect(screen.getByText('12.30%')).toBeTruthy();
  });

  it('주소 ?tab=config 로 열면 설정 탭이 고른 채로 뜬다', async () => {
    renderScreen('/admin/rewards?tab=config');
    await screen.findByText('리뷰 보상');
    const selected = screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true');
    expect(selected?.textContent).toBe('설정');
    expect(within(screen.getByRole('tablist')).getAllByRole('tab')).toHaveLength(2);
  });
});
