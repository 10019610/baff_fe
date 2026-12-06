// @vitest-environment jsdom
// M-047 문의 목록 계약 — 거르기 · 검색 · 쪽 넘기기가 같은 API 를 같은 값으로 부르고, 줄을 누르면 그 문의 상세가 열린다(옛 화면 · LDS 화면 모두 통과).
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

vi.mock('../../../services/api/admin.api', () => ({
  adminApi: {
    getInquiries: vi.fn(),
    getInquiryDetail: vi.fn(),
    replyToInquiry: vi.fn(),
    updateInquiryStatus: vi.fn(),
  },
}));

import { adminApi } from '../../../services/api/admin.api';
import AdminInquiryManagement from '../AdminInquiryManagement';

const api = vi.mocked(adminApi);

const item = (
  inquiryId: number,
  title: string,
  inquiryType: string,
  inquiryStatus: string
) => ({
  inquiryId,
  userId: 9,
  nickname: '민지',
  title,
  content: '내용',
  inquiryType,
  inquiryStatus,
  regDateTime: '2026-12-01T10:00:00',
  replyCount: 0,
});

const page = {
  content: [
    item(5, '체중이 저장되지 않아요', 'BUG', 'RECEIVED'),
    item(6, '배지 기능 요청', 'IMPROVEMENT', 'ANSWERED'),
  ],
  totalElements: 25,
  totalPages: 3,
  number: 0,
  size: 10,
};

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin/inquiries']}>
        <AdminInquiryManagement />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

// ── 화면마다 다른 손동작(옛 화면 → LDS 화면에서 바뀌는 곳은 여기만) ──
/** LDS 화면: 줄 제목 링크(?inquiry=<id>)를 누른다(옛 화면은 표 줄 tr 을 눌렀다) */
async function openInquiry(title: string) {
  const links = await screen.findAllByRole('link', { name: title });
  fireEvent.click(links[0]);
}
/** LDS 화면: LDS 고르기(유형 · 상태)를 열고 항목을 누른다(옛 화면은 shadcn 고르기 n 번째) */
async function chooseFilter(index: number, label: string) {
  fireEvent.click(screen.getByRole('button', { name: ['유형', '상태'][index] }));
  fireEvent.click(await screen.findByRole('option', { name: label }));
}

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
});
beforeEach(() => {
  vi.clearAllMocks();
  api.getInquiries.mockResolvedValue({ data: page } as never);
  api.getInquiryDetail.mockResolvedValue({
    data: {
      ...item(5, '체중이 저장되지 않아요', 'BUG', 'RECEIVED'),
      email: 'm@example.com',
      content: '어제 기록이 사라졌어요',
      replies: [],
    },
  } as never);
});
afterEach(cleanup);

describe('문의 목록 계약', () => {
  it('목록을 그린다 — 첫 쪽 · 10개씩 · 거르기 없음', async () => {
    renderScreen();
    expect(
      (await screen.findAllByText('체중이 저장되지 않아요')).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('배지 기능 요청').length).toBeGreaterThan(0);
    expect(api.getInquiries).toHaveBeenCalledWith({ page: 0, size: 10 });
  });

  it('줄을 누르면 그 문의 상세를 연다 — getInquiryDetail(id)', async () => {
    renderScreen();
    await openInquiry('체중이 저장되지 않아요');
    await waitFor(() => expect(api.getInquiryDetail).toHaveBeenCalledWith(5));
    expect(await screen.findByText('어제 기록이 사라졌어요')).toBeTruthy();
  });

  it('검색 — 쓰는 대로 search 값(앞뒤 공백 뺌) · 첫 쪽', async () => {
    renderScreen();
    await screen.findAllByText('배지 기능 요청');
    const box = screen.queryByRole('searchbox') ?? screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: ' 배지 ' } });
    await waitFor(() =>
      expect(api.getInquiries).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        search: '배지',
      })
    );
  });

  it('유형 · 상태 거르기 — type BUG · status RECEIVED', async () => {
    renderScreen();
    await screen.findAllByText('배지 기능 요청');
    await chooseFilter(0, '버그');
    await waitFor(() =>
      expect(api.getInquiries).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        type: 'BUG',
      })
    );
    await chooseFilter(1, '접수');
    await waitFor(() =>
      expect(api.getInquiries).toHaveBeenCalledWith({
        page: 0,
        size: 10,
        type: 'BUG',
        status: 'RECEIVED',
      })
    );
  });

  it('다음 쪽 — page 1', async () => {
    renderScreen();
    await screen.findAllByText('배지 기능 요청');
    fireEvent.click(screen.getByRole('button', { name: /다음/ }));
    await waitFor(() =>
      expect(api.getInquiries).toHaveBeenCalledWith({ page: 1, size: 10 })
    );
  });
});
