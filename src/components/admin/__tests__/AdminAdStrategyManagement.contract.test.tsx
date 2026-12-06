// @vitest-environment jsdom
// M-047 광고전략 계약 — 광고 지표 일별 저장 · D+7 사유 저장 · 배포 마커 등록이 옛 화면과 같은 값을 보낸다.
// 바뀌어도 되는 것은 누르는 방법(탭 · 달력)뿐 — 보내는 값은 그대로다.
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../../services/api/Api.ts', () => ({ api, BASE_URL: '' }));

import AdminAdStrategyManagement from '../AdminAdStrategyManagement';
import { getYesterday } from '../../../utils/AdMetricUtil';

const OLD_DATE = '2026-11-01';
const DAILY_KEYS = [
  'tossRevenueR',
  'tossRevenueF',
  'tossRevenueBTotal',
  'tossRevenueI',
  'ecpmRReported',
  'ecpmFReported',
  'ecpmBTotalReported',
  'ecpmIReported',
  'ctrRReported',
  'ctrFReported',
  'ctrBTotalReported',
  'ctrIReported',
  'impressionRReported',
  'impressionFReported',
  'impressionBTotal',
  'impressionI',
  'newUsersReported',
  'totalUsersReported',
  'retentionD1New',
  'retentionD1Total',
] as const;

const KPI = {
  netProfit: 1500,
  totalEcpm: 320,
  activeUsersRaw: 42,
  coreActions: { weightLog: 5, attendance: 6, exchange: 2 },
  newSignups: 3,
  cumulativeGramBalance: { totalIssued: 900, circulating: 400, holders: 12 },
  observedImpressionR: 10,
  daily: null,
};

function respond(url: string, config?: { params?: Record<string, string> }) {
  const params = config?.params ?? {};
  if (url === '/admin/ad-metrics/kpi') return { data: KPI };
  if (url === '/admin/ad-metrics/daily-table') return { data: [] };
  if (url === '/admin/ad-metrics/deploys')
    return {
      data: [
        {
          id: 1,
          metricDate: '2026-11-20',
          deployVersion: 'v1.4.0',
          deployNote: null,
        },
      ],
    };
  if (url === '/admin/dashboard/toss-ad/configs') return { data: [] };
  if (url === '/admin/ad-metrics/daily' && params.from) {
    return { data: [{ metricDate: OLD_DATE, tossRevenueR: 10 }] };
  }
  if (url === '/admin/ad-metrics/daily' && params.date === OLD_DATE) {
    return {
      data: {
        daily: { metricDate: OLD_DATE, tossRevenueR: 10 },
        banners: [],
        images: [],
        rewards: [],
        interstitials: [],
      },
    };
  }
  if (url === '/admin/ad-metrics/daily')
    return {
      data: {
        daily: null,
        banners: [],
        images: [],
        rewards: [],
        interstitials: [],
      },
    };
  throw new Error(`unexpected GET ${url}`);
}

let search = '';
function Where() {
  search = useLocation().search;
  return null;
}

function renderAt(path = '/admin/ad-strategy') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/admin/ad-strategy"
            element={
              <>
                <AdminAdStrategyManagement />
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

/** 숫자 칸 — 화면 순서대로(R 미분리 4 · R 꺼내기 4 · F 미분리 4 · F 위치 8 · B 미분리 4 · B 위치 8 · I 4 · 유저 4) */
const numberInputs = () =>
  Array.from(
    document.querySelectorAll<HTMLInputElement>('input[type="number"]')
  );
const type = (el: HTMLElement, value: string) =>
  fireEvent.change(el, { target: { value } });

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 배포 날짜 고르기 — 옛 화면은 날짜 칸(넷째), LDS 화면은 달력에서 날을 누른다 */
function pickDeployDate(ymd: string) {
  const dateInputs =
    document.querySelectorAll<HTMLInputElement>('input[type="date"]');
  if (dateInputs.length >= 4) {
    type(dateInputs[3], ymd);
    return;
  }
  fireEvent.click(screen.getByLabelText('배포 날짜'));
  const day = document.querySelector<HTMLElement>(`[data-ymd="${ymd}"]`);
  if (!day) throw new Error(`no day ${ymd}`);
  fireEvent.click(day);
}

beforeEach(() => {
  api.get.mockImplementation(
    (url: string, config?: { params?: Record<string, string> }) =>
      Promise.resolve(respond(url, config))
  );
  api.post.mockImplementation(() => Promise.resolve({ data: {} }));
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(() => Promise.resolve()) },
    configurable: true,
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('광고전략 계약 — 분석', () => {
  it('어제 날짜로 KPI 를 부르고 순손익을 보인다', async () => {
    renderAt();
    expect(await screen.findByText('1,500원')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/admin/ad-metrics/kpi', {
      params: { date: getYesterday() },
    });
  });
});

describe('광고전략 계약 — 데이터 입력', () => {
  it('새 날짜 저장은 고친 칸만 담아 /admin/ad-metrics/daily 로 보낸다', async () => {
    renderAt();
    openTab('데이터 입력');
    await screen.findByRole('button', { name: '신규 저장' });
    await waitFor(() => expect(numberInputs().length).toBe(40));
    const inputs = numberInputs();
    type(inputs[0], '100'); // R 미분리 노출
    type(inputs[7], '50'); // R 꺼내기 완료 수익
    type(inputs[36], '7'); // 신규유저
    type(screen.getByPlaceholderText(/ait\.v2\.live/), 'ait.v2.live.abc');
    fireEvent.click(screen.getByRole('button', { name: '신규 저장' }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith('/admin/ad-metrics/daily', {
      metricDate: getYesterday(),
      impressionRReported: 100,
      newUsersReported: 7,
      rewards: [
        {
          adPositionCode: 'EXCHANGE_RESULT',
          impression: null,
          ctrReported: null,
          ecpmReported: null,
          revenue: 50,
        },
      ],
      banners: [
        {
          adPositionCode: 'OTHER',
          impression: null,
          ctrReported: null,
          ecpmReported: null,
          revenue: null,
          adIdSnapshot: 'ait.v2.live.abc',
        },
      ],
      images: undefined,
      interstitials: undefined,
      reason: undefined,
    });
  });

  it('D+7 지난 날짜를 고치면 사유를 받아 같이 보낸다', async () => {
    renderAt();
    openTab('데이터 입력');
    fireEvent.click(await screen.findByText(OLD_DATE.slice(5)));
    const save = await screen.findByRole('button', { name: '수정 저장' });
    fireEvent.click(save);
    const dialog = await screen.findByRole('dialog');
    type(within(dialog).getByRole('textbox'), '콘솔 재산정');
    fireEvent.click(
      within(dialog).getByRole('button', { name: '수정 + 이력 적재' })
    );
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const daily = Object.fromEntries(
      DAILY_KEYS.map((k) => [k, k === 'tossRevenueR' ? 10 : null])
    );
    expect(api.post).toHaveBeenCalledWith('/admin/ad-metrics/daily', {
      metricDate: OLD_DATE,
      ...daily,
      banners: undefined,
      images: undefined,
      rewards: undefined,
      interstitials: undefined,
      reason: '콘솔 재산정',
    });
  });

  it('배포 마커는 날짜 · 버전 · 메모(앞뒤 공백 없이)를 보낸다', async () => {
    renderAt();
    openTab('데이터 입력');
    expect(await screen.findByText('v1.4.0')).toBeTruthy();
    const ymd = localToday();
    pickDeployDate(ymd);
    type(screen.getByPlaceholderText('v1.5.0'), ' v1.5.0 ');
    type(screen.getByPlaceholderText('주요 변경사항'), ' 배너 위치 변경 ');
    fireEvent.click(screen.getByRole('button', { name: '등록' }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith('/admin/ad-metrics/deploys', {
      metricDate: ymd,
      deployVersion: 'v1.5.0',
      deployNote: '배너 위치 변경',
    });
  });
});

describe('광고전략 계약 — AI 보고용', () => {
  it('어제 날짜 마크다운을 만들고 전체 복사한다', async () => {
    renderAt();
    openTab('AI 보고용');
    const yesterday = getYesterday();
    const box = await screen.findByDisplayValue(
      new RegExp(`# ${yesterday} 광고 분석`)
    );
    await waitFor(() =>
      expect((box as HTMLTextAreaElement).value).toContain('- 순손익: +1,500원')
    );
    fireEvent.click(screen.getByRole('button', { name: /전체 복사/ }));
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        (box as HTMLTextAreaElement).value
      )
    );
  });
});

describe('광고전략 주소 · 정리 (M-047 새 요구)', () => {
  it('?tab=input 으로 열면 데이터 입력이 열리고, 탭을 바꾸면 주소에 남는다', async () => {
    renderAt('/admin/ad-strategy?tab=input');
    expect(
      await screen.findByRole('button', { name: '신규 저장' })
    ).toBeTruthy();
    openTab('AI 보고용');
    await waitFor(() => expect(search).toContain('tab=aiReport'));
  });

  it('「P0 subset」 배지 · 「추가 예정」 안내가 없다', async () => {
    renderAt();
    await screen.findByText('1,500원');
    expect(screen.queryByText(/P0 subset/)).toBeNull();
    expect(screen.queryByText(/추가 예정/)).toBeNull();
  });
});
